import io
import os
import time
from collections import Counter
from pathlib import Path
from threading import Lock

import pandas as pd
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware

from api.cache import CACHE_AVAILABLE, get_cached_prediction, set_cached_prediction
from api.explainability import explain_prediction
from api.schemas import (
    BatchPredictionItem,
    BatchPredictionResponse,
    CustomerInput,
    ExplanationResponse,
    HealthResponse,
    MetricsResponse,
    ModelInfoResponse,
    PredictionResponse,
)
from api.predict import predict_single, predict_batch, load_model_data, get_model_data
from model.config import BUNDLE_LABELS

app = FastAPI(
    title="Insurance Bundle Recommender API",
    description="""
## Intelligent Insurance Bundle Prediction

Predict the most suitable insurance bundle from customer profile, policy history, and risk factors.

### Features
- Single prediction with confidence scores
- Batch prediction via CSV upload
- SHAP explanations for model transparency
- Optional Redis caching for repeated queries
- Runtime monitoring metrics endpoint
    """,
    version="1.0.0",
    contact={"name": "Team Mindctrl"},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

prediction_counter: Counter[int] = Counter()
metrics_lock = Lock()
total_predictions = 0
total_latency_ms = 0.0
cache_hits = 0


def _record_prediction(predicted_bundle: int, latency_ms: float, from_cache: bool) -> None:
    """Track lightweight in-memory prediction metrics."""
    global total_predictions, total_latency_ms, cache_hits
    with metrics_lock:
        total_predictions += 1
        total_latency_ms += latency_ms
        prediction_counter[predicted_bundle] += 1
        if from_cache:
            cache_hits += 1


@app.on_event("startup")
async def startup():
    """Load model into memory once at startup."""
    app.state.start_time = time.time()
    load_model_data()


# ---------- 1. Health Check ----------


@app.get(
    "/health",
    response_model=HealthResponse,
    tags=["System"],
    summary="Service health check",
)
def health_check():
    """Check API and model readiness."""
    try:
        model_data = get_model_data()
        model_type = type(model_data["model"]).__name__
        return HealthResponse(
            status="healthy",
            model_loaded=True,
            model_type=model_type,
            cache_available=CACHE_AVAILABLE,
        )
    except Exception:
        return HealthResponse(
            status="unhealthy",
            model_loaded=False,
            model_type="unknown",
            cache_available=CACHE_AVAILABLE,
        )


# ---------- 2. Single Predict ----------


@app.post(
    "/predict",
    response_model=PredictionResponse,
    tags=["Inference"],
    summary="Predict coverage bundle for one customer",
    responses={
        200: {
            "description": "Prediction generated successfully.",
            "content": {
                "application/json": {
                    "example": {
                        "predicted_bundle": 3,
                        "bundle_name": "Family Comprehensive",
                        "confidence": 0.84,
                        "all_probabilities": {"0": 0.01, "3": 0.84, "9": 0.02},
                        "inference_time_ms": 45.7,
                        "from_cache": False,
                    }
                }
            },
        },
        500: {"description": "Prediction failed due to internal error."},
    },
)
def predict(profile: CustomerInput):
    """Predict a single customer's most likely insurance bundle."""
    request_start = time.perf_counter()
    payload = profile.model_dump()
    try:
        cached = get_cached_prediction(payload)
        if cached:
            cached["from_cache"] = True
            total_ms = (time.perf_counter() - request_start) * 1000
            _record_prediction(
                predicted_bundle=int(cached["predicted_bundle"]),
                latency_ms=total_ms,
                from_cache=True,
            )
            return PredictionResponse(**cached)

        result = predict_single(payload)
        result["from_cache"] = False
        set_cached_prediction(payload, result)

        total_ms = (time.perf_counter() - request_start) * 1000
        _record_prediction(
            predicted_bundle=int(result["predicted_bundle"]),
            latency_ms=total_ms,
            from_cache=False,
        )
        return PredictionResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")


# ---------- 3. Batch Predict ----------


@app.post(
    "/predict/batch",
    response_model=BatchPredictionResponse,
    tags=["Inference"],
    summary="Predict coverage bundles for multiple customers",
)
async def predict_batch_endpoint(
    profiles: list[CustomerInput] | None = None,
    file: UploadFile | None = File(None),
):
    """Accept a JSON array of profiles OR a CSV file upload."""
    try:
        if file is not None:
            contents = await file.read()
            df = pd.read_csv(io.BytesIO(contents))
            data_list = df.to_dict(orient="records")
        elif profiles is not None:
            data_list = [p.model_dump() for p in profiles]
        else:
            raise HTTPException(
                status_code=400,
                detail="Provide either a JSON array body or a CSV file upload.",
            )

        result = predict_batch(data_list)
        return BatchPredictionResponse(
            predictions=[BatchPredictionItem(**r) for r in result["predictions"]],
            total=result["total"],
            inference_time_ms=result["inference_time_ms"],
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Batch prediction failed: {e}")


# ---------- 4. Explain ----------


@app.post(
    "/explain",
    response_model=ExplanationResponse,
    tags=["Explainability"],
    summary="Return feature-level explanation for one prediction",
)
def explain(profile: CustomerInput):
    """Return top positive/negative factors behind a prediction."""
    try:
        result = explain_prediction(profile.model_dump())
        return ExplanationResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Explanation failed: {e}")


# ---------- 5. Model Info ----------


@app.get(
    "/model/info",
    response_model=ModelInfoResponse,
    tags=["System"],
    summary="Return model metadata and feature list",
)
def model_info():
    """Expose model metadata for transparency and debugging."""
    try:
        model_data = get_model_data()
        model = model_data["model"]
        feature_columns = model_data["feature_columns"]

        model_path = Path(__file__).resolve().parent.parent / "model" / "model.joblib"
        size_mb = round(os.path.getsize(model_path) / (1024 * 1024), 1)

        return ModelInfoResponse(
            model_type=type(model).__name__,
            n_features=len(feature_columns),
            n_classes=len(BUNDLE_LABELS),
            model_size_mb=size_mb,
            feature_names=feature_columns,
            bundle_labels={str(k): v for k, v in BUNDLE_LABELS.items()},
        )
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Could not retrieve model info: {e}"
        )


# ---------- 6. Runtime Metrics ----------


@app.get(
    "/metrics",
    response_model=MetricsResponse,
    tags=["System"],
    summary="Lightweight in-memory runtime metrics",
)
def metrics():
    """Return API-level usage and latency metrics."""
    start_time = getattr(app.state, "start_time", time.time())
    uptime = time.time() - start_time
    with metrics_lock:
        total = total_predictions
        avg_latency_ms = round(total_latency_ms / max(total, 1), 2)
        hits = cache_hits
        hit_rate = round((hits / max(total, 1)) * 100, 2)
        distribution = {str(k): v for k, v in prediction_counter.items()}

    return MetricsResponse(
        total_predictions=total,
        cache_hits=hits,
        cache_hit_rate=hit_rate,
        bundle_distribution=distribution,
        average_latency_ms=avg_latency_ms,
        uptime_seconds=round(uptime, 2),
    )

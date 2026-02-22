import io
import os
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware

from api.schemas import (
    CustomerInput,
    PredictionResponse,
    BatchPredictionResponse,
    BatchPredictionItem,
    ExplanationResponse,
    HealthResponse,
    ModelInfoResponse,
)
from api.predict import predict_single, predict_batch, load_model_data, get_model_data
from api.explainability import explain_prediction
from model.config import BUNDLE_LABELS

app = FastAPI(
    title="Insurance Bundle Recommender API",
    description="Predicts the most suitable insurance bundle for a customer profile.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    """Load model into memory once at startup."""
    load_model_data()


# ---------- 1. Health Check ----------


@app.get("/health", response_model=HealthResponse)
def health_check():
    try:
        model_data = get_model_data()
        model_type = type(model_data["model"]).__name__
        return HealthResponse(
            status="healthy", model_loaded=True, model_type=model_type
        )
    except Exception:
        return HealthResponse(
            status="unhealthy", model_loaded=False, model_type="unknown"
        )


# ---------- 2. Single Predict ----------


@app.post("/predict", response_model=PredictionResponse)
def predict(profile: CustomerInput):
    try:
        result = predict_single(profile.model_dump())
        return PredictionResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")


# ---------- 3. Batch Predict ----------


@app.post("/predict/batch", response_model=BatchPredictionResponse)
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


@app.post("/explain", response_model=ExplanationResponse)
def explain(profile: CustomerInput):
    try:
        result = explain_prediction(profile.model_dump())
        return ExplanationResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Explanation failed: {e}")


# ---------- 5. Model Info ----------


@app.get("/model/info", response_model=ModelInfoResponse)
def model_info():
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

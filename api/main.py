from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from api.schemas import (
    CustomerProfile,
    PredictionResponse,
    BatchPredictionResponse,
    ExplanationResponse,
    HealthResponse,
)
from api.predict import predict_single, predict_batch, get_model_data
from api.explainability import explain_prediction

app = FastAPI(
    title="Insurance Bundle Recommender API",
    description="Predict the best insurance coverage bundle for a customer profile.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
def health_check():
    try:
        get_model_data()
        return HealthResponse(status="healthy", model_loaded=True)
    except Exception:
        return HealthResponse(status="unhealthy", model_loaded=False)


@app.post("/predict", response_model=PredictionResponse)
def predict(profile: CustomerProfile):
    try:
        result = predict_single(profile.model_dump())
        return PredictionResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict/batch", response_model=BatchPredictionResponse)
def predict_batch_endpoint(profiles: list[CustomerProfile]):
    try:
        data_list = [p.model_dump() for p in profiles]
        results = predict_batch(data_list)
        return BatchPredictionResponse(
            predictions=[PredictionResponse(**r) for r in results],
            count=len(results),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/explain", response_model=ExplanationResponse)
def explain(profile: CustomerProfile):
    try:
        result = explain_prediction(profile.model_dump())
        return ExplanationResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

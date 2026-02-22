import time
import joblib
import numpy as np
import pandas as pd
from pathlib import Path

from model.config import BUNDLE_LABELS, FEATURE_COLUMNS, CATEGORICAL_FEATURES
from model.features import build_features

_model_data = None


def load_model_data():
    """Load and cache the model artifacts. Called once at startup."""
    global _model_data
    model_path = Path(__file__).resolve().parent.parent / "model" / "model.joblib"
    _model_data = joblib.load(model_path)
    return _model_data


def get_model_data():
    """Return cached model data, loading if necessary."""
    global _model_data
    if _model_data is None:
        load_model_data()
    return _model_data


def preprocess(df: pd.DataFrame) -> pd.DataFrame:
    """Full preprocessing pipeline: feature engineering + encoding."""
    model_data = get_model_data()
    encoders = model_data["encoders"]
    feature_columns = model_data["feature_columns"]

    df = build_features(df)

    # Handle missing values
    for col in df.select_dtypes(include=["float64", "int64"]).columns:
        if df[col].isnull().sum() > 0:
            df[col] = df[col].fillna(0)

    for col in df.select_dtypes(include=["object"]).columns:
        if col not in ["User_ID", "Purchased_Coverage_Bundle"]:
            if df[col].isnull().sum() > 0:
                df[col] = df[col].fillna("Unknown")

    # Encode categorical variables
    for col in CATEGORICAL_FEATURES:
        if col in df.columns and col in encoders:
            le = encoders[col]
            df[col + "_encoded"] = df[col].astype(str).apply(
                lambda x, le=le: le.transform([x])[0] if x in le.classes_ else -1
            )

    # Drop non-feature columns
    cols_to_drop = (
        ["User_ID"]
        + CATEGORICAL_FEATURES
        + ["Broker_ID", "Employer_ID", "Deductible_Numeric"]
    )
    if "Purchased_Coverage_Bundle" in df.columns:
        cols_to_drop.append("Purchased_Coverage_Bundle")

    df = df.drop(columns=[c for c in cols_to_drop if c in df.columns], errors="ignore")

    # Handle infinities
    df = df.replace([np.inf, -np.inf], np.nan).fillna(0)

    # Ensure columns match training
    for col in feature_columns:
        if col not in df.columns:
            df[col] = 0

    return df[feature_columns]


def predict_single(data: dict) -> dict:
    """Predict bundle for a single customer profile with timing."""
    model_data = get_model_data()
    model = model_data["model"]

    df = pd.DataFrame([data])
    user_id = data.get("User_ID")

    start = time.perf_counter()
    processed = preprocess(df)
    prediction = int(model.predict(processed)[0])
    probas = model.predict_proba(processed)[0]
    elapsed_ms = (time.perf_counter() - start) * 1000

    bundle_name = BUNDLE_LABELS.get(prediction, f"Bundle {prediction}")

    return {
        "predicted_bundle": prediction,
        "bundle_name": bundle_name,
        "confidence": round(float(np.max(probas)), 4),
        "all_probabilities": {
            str(i): round(float(p), 4) for i, p in enumerate(probas)
        },
        "inference_time_ms": round(elapsed_ms, 1),
        "user_id": user_id,
    }


def predict_batch(data_list: list[dict]) -> dict:
    """Predict bundles for multiple customer profiles."""
    start = time.perf_counter()

    df = pd.DataFrame(data_list)
    user_ids = df.get("User_ID")

    model_data = get_model_data()
    model = model_data["model"]

    processed = preprocess(df)
    predictions = model.predict(processed)
    probas = model.predict_proba(processed)

    elapsed_ms = (time.perf_counter() - start) * 1000

    results = []
    for i, (pred, proba) in enumerate(zip(predictions, probas)):
        pred_int = int(pred)
        results.append({
            "User_ID": str(user_ids.iloc[i]) if user_ids is not None else None,
            "predicted_bundle": pred_int,
            "bundle_name": BUNDLE_LABELS.get(pred_int, f"Bundle {pred_int}"),
            "confidence": round(float(np.max(proba)), 4),
        })

    return {
        "predictions": results,
        "total": len(results),
        "inference_time_ms": round(elapsed_ms, 1),
    }

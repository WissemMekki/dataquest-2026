import joblib
import numpy as np
import pandas as pd
from pathlib import Path

from model.config import BUNDLE_LABELS, FEATURE_COLUMNS, CATEGORICAL_FEATURES
from model.features import build_features

_model_data = None


def get_model_data():
    """Load and cache the model artifacts."""
    global _model_data
    if _model_data is None:
        model_path = Path(__file__).resolve().parent.parent / "model" / "model.joblib"
        _model_data = joblib.load(model_path)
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
        ["User_ID"] + CATEGORICAL_FEATURES + ["Broker_ID", "Employer_ID", "Deductible_Numeric"]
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
    """Predict bundle for a single customer profile."""
    model_data = get_model_data()
    model = model_data["model"]

    df = pd.DataFrame([data])
    user_id = data.get("User_ID")
    processed = preprocess(df)

    prediction = int(model.predict(processed)[0])
    bundle_name = BUNDLE_LABELS.get(prediction, f"Bundle {prediction}")

    result = {
        "user_id": user_id,
        "predicted_bundle_id": prediction,
        "predicted_bundle_name": bundle_name,
    }

    if hasattr(model, "predict_proba"):
        probas = model.predict_proba(processed)[0]
        result["confidence"] = float(np.max(probas))
        result["probabilities"] = {
            BUNDLE_LABELS.get(i, f"Bundle {i}"): round(float(p), 4)
            for i, p in enumerate(probas)
        }

    return result


def predict_batch(data_list: list[dict]) -> list[dict]:
    """Predict bundles for multiple customer profiles."""
    return [predict_single(d) for d in data_list]

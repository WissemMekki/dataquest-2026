import time
import shap
import numpy as np
import pandas as pd

from api.predict import get_model_data, preprocess
from model.config import BUNDLE_LABELS

_explainer = None


def _get_explainer():
    """Cache the SHAP TreeExplainer (expensive to create)."""
    global _explainer
    if _explainer is None:
        model_data = get_model_data()
        _explainer = shap.TreeExplainer(model_data["model"])
    return _explainer


def explain_prediction(data: dict) -> dict:
    """Generate SHAP explanation for a single prediction."""
    model_data = get_model_data()
    model = model_data["model"]

    df = pd.DataFrame([data])

    start = time.perf_counter()
    processed = preprocess(df)

    prediction = int(model.predict(processed)[0])
    probas = model.predict_proba(processed)[0]
    bundle_name = BUNDLE_LABELS.get(prediction, f"Bundle {prediction}")
    confidence = round(float(np.max(probas)), 4)

    try:
        explainer = _get_explainer()
        shap_values = explainer.shap_values(processed)

        # For multi-class, shap_values is a list of arrays (one per class)
        if isinstance(shap_values, list):
            class_shap = shap_values[prediction][0]
        else:
            class_shap = shap_values[0]

        feature_names = processed.columns.tolist()
        feature_values = processed.iloc[0].to_dict()

        # Split into positive and negative factors
        positive_factors = []
        negative_factors = []

        for name, shap_val in sorted(
            zip(feature_names, class_shap), key=lambda x: abs(x[1]), reverse=True
        ):
            entry = {
                "feature": name,
                "impact": round(float(shap_val), 4),
                "value": round(float(feature_values.get(name, 0)), 4),
            }
            if shap_val > 0:
                positive_factors.append(entry)
            elif shap_val < 0:
                negative_factors.append(entry)

        explanation = {
            "top_positive_factors": positive_factors[:5],
            "top_negative_factors": negative_factors[:5],
        }

    except Exception:
        # Fallback to feature importances if SHAP fails
        importances = model.feature_importances_
        feature_names = model_data["feature_columns"]
        feature_values = processed.iloc[0].to_dict()

        top_idx = np.argsort(importances)[::-1][:5]
        explanation = {
            "top_positive_factors": [
                {
                    "feature": feature_names[i],
                    "impact": round(float(importances[i]), 4),
                    "value": round(float(feature_values.get(feature_names[i], 0)), 4),
                }
                for i in top_idx
            ],
            "top_negative_factors": [],
        }

    elapsed_ms = (time.perf_counter() - start) * 1000

    return {
        "predicted_bundle": prediction,
        "bundle_name": bundle_name,
        "confidence": confidence,
        "explanation": explanation,
        "inference_time_ms": round(elapsed_ms, 1),
    }

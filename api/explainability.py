import shap
import numpy as np
import pandas as pd

from api.predict import get_model_data, preprocess
from model.config import BUNDLE_LABELS


def explain_prediction(data: dict) -> dict:
    """Generate SHAP explanation for a single prediction."""
    model_data = get_model_data()
    model = model_data["model"]

    df = pd.DataFrame([data])
    user_id = data.get("User_ID")
    processed = preprocess(df)

    prediction = int(model.predict(processed)[0])
    bundle_name = BUNDLE_LABELS.get(prediction, f"Bundle {prediction}")

    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(processed)

    # For multi-class, shap_values is a list of arrays (one per class)
    if isinstance(shap_values, list):
        class_shap = shap_values[prediction][0]
    else:
        class_shap = shap_values[0]

    feature_names = processed.columns.tolist()
    importance = sorted(
        zip(feature_names, class_shap),
        key=lambda x: abs(x[1]),
        reverse=True,
    )

    top_features = [
        {"feature": name, "shap_value": round(float(val), 4), "direction": "positive" if val > 0 else "negative"}
        for name, val in importance[:10]
    ]

    return {
        "user_id": user_id,
        "predicted_bundle_id": prediction,
        "predicted_bundle_name": bundle_name,
        "top_features": top_features,
        "shap_values": {name: round(float(val), 4) for name, val in importance},
    }

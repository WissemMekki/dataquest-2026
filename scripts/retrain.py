"""
Retraining pipeline for the Insurance Bundle Recommender.

Usage:
    python scripts/retrain.py --data path/to/new_train.csv --output model/model.joblib
"""

from __future__ import annotations

import argparse
import sys
from datetime import datetime
from pathlib import Path

import joblib
import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.metrics import f1_score
from sklearn.model_selection import StratifiedKFold
from sklearn.preprocessing import LabelEncoder

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from model.config import CATEGORICAL_FEATURES, FEATURE_COLUMNS  # noqa: E402
from model.features import build_features  # noqa: E402


def preprocess_training_data(
    df: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.Series, dict[str, LabelEncoder]]:
    """Build model-ready feature matrix aligned to FEATURE_COLUMNS."""
    if "Purchased_Coverage_Bundle" not in df.columns:
        raise ValueError("Input data must contain 'Purchased_Coverage_Bundle'.")

    df = build_features(df.copy())
    target = pd.to_numeric(df["Purchased_Coverage_Bundle"], errors="raise").astype(int)
    encoders: dict[str, LabelEncoder] = {}

    for col in CATEGORICAL_FEATURES:
        if col in df.columns:
            series = df[col].fillna("Unknown").astype(str)
            encoder = LabelEncoder()
            df[f"{col}_encoded"] = encoder.fit_transform(series)
            encoders[col] = encoder

    cols_to_drop = (
        ["User_ID"]
        + CATEGORICAL_FEATURES
        + ["Broker_ID", "Employer_ID", "Deductible_Numeric", "Purchased_Coverage_Bundle"]
    )
    features = df.drop(columns=[c for c in cols_to_drop if c in df.columns], errors="ignore")

    features = features.replace([np.inf, -np.inf], np.nan).fillna(0)

    for col in FEATURE_COLUMNS:
        if col not in features.columns:
            features[col] = 0

    return features[FEATURE_COLUMNS], target, encoders


def build_model() -> lgb.LGBMClassifier:
    """Return a strong tabular baseline model for multi-class classification."""
    return lgb.LGBMClassifier(
        objective="multiclass",
        num_leaves=63,
        n_estimators=450,
        learning_rate=0.05,
        colsample_bytree=0.85,
        subsample=0.9,
        random_state=42,
        verbose=-1,
    )


def retrain(data_path: str, output_path: str, n_splits: int = 5) -> None:
    """Train and persist a model artifact compatible with the FastAPI service."""
    print(f"[{datetime.now()}] Loading data from {data_path}")
    df = pd.read_csv(data_path)

    print(f"[{datetime.now()}] Building features and encoders...")
    features, target, encoders = preprocess_training_data(df)

    class_counts = target.value_counts()
    effective_splits = min(n_splits, int(class_counts.min()))
    if effective_splits < 2:
        raise ValueError("Not enough rows per class for cross-validation (need at least 2).")

    print(f"[{datetime.now()}] Running {effective_splits}-fold stratified CV...")
    skf = StratifiedKFold(n_splits=effective_splits, shuffle=True, random_state=42)
    scores: list[float] = []

    for fold, (train_idx, val_idx) in enumerate(skf.split(features, target), start=1):
        x_train, x_val = features.iloc[train_idx], features.iloc[val_idx]
        y_train, y_val = target.iloc[train_idx], target.iloc[val_idx]

        model = build_model()
        model.fit(x_train, y_train)
        preds = model.predict(x_val)
        score = float(f1_score(y_val, preds, average="macro"))
        scores.append(score)
        print(f"  Fold {fold}: Macro F1 = {score:.4f}")

    mean_cv = sum(scores) / len(scores)
    print(f"[{datetime.now()}] Mean CV Macro F1: {mean_cv:.4f}")

    print(f"[{datetime.now()}] Training final model on full dataset...")
    final_model = build_model()
    final_model.fit(features, target)

    artifact = {
        "model": final_model,
        "encoders": encoders,
        "feature_columns": FEATURE_COLUMNS,
        "trained_at": datetime.now().isoformat(),
        "cv_macro_f1_mean": round(mean_cv, 6),
    }

    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(artifact, output)
    print(f"[{datetime.now()}] Model artifact saved to {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Retrain insurance bundle model.")
    parser.add_argument("--data", required=True, help="Path to training CSV file")
    parser.add_argument(
        "--output",
        default="model/model.joblib",
        help="Output artifact path (joblib)",
    )
    parser.add_argument(
        "--folds",
        type=int,
        default=5,
        help="Number of stratified CV folds",
    )
    args = parser.parse_args()

    retrain(data_path=args.data, output_path=args.output, n_splits=args.folds)

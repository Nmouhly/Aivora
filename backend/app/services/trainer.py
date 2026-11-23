"""Fit and persist complete preprocessing and estimator pipelines."""
import json
from pathlib import Path
from uuid import uuid4

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor, GradientBoostingRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression, LinearRegression, Ridge
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, mean_absolute_error,
                             mean_squared_error, precision_score, r2_score, recall_score)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier
from sklearn.utils.multiclass import type_of_target

from app.schemas.training import AlgorithmResult, TrainingSummary

MODEL_DIR = Path(__file__).resolve().parents[2] / "models"


class Trainer:
    def train(self, model_id, task, input_cols, output_cols, frame):
        columns = input_cols + output_cols
        if not input_cols or len(output_cols) != 1 or len(set(columns)) != len(columns):
            raise ValueError("Select distinct input columns and one separate target column")
        if not set(columns).issubset(frame.columns):
            raise ValueError("Selected columns do not exist in the CSV")
        target = frame[output_cols[0]]
        if task == "regression":
            target = pd.to_numeric(target, errors="coerce")
        usable = target.notna()
        X, y = frame.loc[usable, input_cols], target.loc[usable]
        if len(y) < 8 or X.isna().all().all():
            raise ValueError("The dataset requires at least eight labeled rows and usable features")
        classification = task == "classification"
        if classification and (type_of_target(y) not in {"binary", "multiclass"}
                               or y.nunique() < 2 or y.value_counts().min() < 2):
            raise ValueError("Classification requires discrete labels and at least two rows per class")
        test_size = max(2, int(np.ceil(len(y) * 0.2)), y.nunique() if classification else 0)
        if classification and len(y) - test_size < y.nunique():
            raise ValueError("The dataset is too small for a stratified split")
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=test_size, random_state=42, stratify=y if classification else None)
        if classification and (y_train.nunique() != y.nunique() or y_test.nunique() != y.nunique()):
            raise ValueError("Every class must be represented in both evaluation splits")
        X_train, X_test = X_train.copy(), X_test.copy()
        numeric = X_train.select_dtypes(include="number").columns.tolist()
        categorical = [column for column in input_cols if column not in numeric]
        for frame_part in (X_train, X_test):
            for column in categorical:
                frame_part[column] = frame_part[column].map(
                    lambda value: str(value) if pd.notna(value) else float("nan"))
        if classification:
            estimators = {
                "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
                "Random Forest": RandomForestClassifier(n_estimators=100, random_state=42),
                "Decision Tree": DecisionTreeClassifier(random_state=42),
            }
        else:
            estimators = {
                "Linear Regression": LinearRegression(),
                "Ridge Regression": Ridge(alpha=1),
                "Random Forest": RandomForestRegressor(n_estimators=100, random_state=42),
                "Gradient Boosting": GradientBoostingRegressor(random_state=42),
            }
        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        run = uuid4().hex
        results = []
        artifacts = []
        try:
            for name, estimator in estimators.items():
                preprocess = ColumnTransformer([
                    ("numeric", make_pipeline(SimpleImputer(strategy="median", keep_empty_features=True),
                                              StandardScaler()), numeric),
                    ("categorical", make_pipeline(SimpleImputer(strategy="constant", fill_value="",
                                                                keep_empty_features=True),
                                                  OneHotEncoder(handle_unknown="ignore",
                                                                max_categories=32)), categorical),
                ])
                pipeline = make_pipeline(preprocess, estimator)
                pipeline.fit(X_train, y_train)
                predicted = pipeline.predict(X_test)
                if classification:
                    metrics = {
                        "accuracy": float(accuracy_score(y_test, predicted)),
                        "f1_score": float(f1_score(y_test, predicted, average="weighted", zero_division=0)),
                        "precision": float(precision_score(y_test, predicted, average="weighted", zero_division=0)),
                        "recall": float(recall_score(y_test, predicted, average="weighted", zero_division=0)),
                        "confusion_matrix": confusion_matrix(y_test, predicted).tolist(),
                    }
                else:
                    metrics = {"MSE": float(mean_squared_error(y_test, predicted)),
                               "MAE": float(mean_absolute_error(y_test, predicted)),
                               "R2": float(r2_score(y_test, predicted))}
                path = MODEL_DIR / f"model_{model_id}_{run}_{name.replace(' ', '_')}.pkl"
                artifacts.append(path)
                joblib.dump(pipeline, path)
                results.append(AlgorithmResult(algorithm=name, metrics=metrics,
                                               model_path=str(Path("models") / path.name)))
            if classification:
                best = max(results, key=lambda result: result.metrics["accuracy"])
                justification = "Highest holdout accuracy"
            else:
                best = min(results, key=lambda result: result.metrics["MSE"])
                justification = "Lowest holdout mean squared error"
            metadata = {"best_algorithm": best.algorithm, "task": task, "input_columns": input_cols,
                        "output_columns": output_cols,
                        "artifacts": {result.algorithm: result.model_path for result in results}}
            manifest = MODEL_DIR / f"model_{model_id}_{run}_metadata.json"
            artifacts.append(manifest)
            manifest.write_text(json.dumps(metadata), encoding="utf-8")
        except Exception:
            for path in artifacts:
                path.unlink(missing_ok=True)
            raise
        return TrainingSummary(best_algorithm=best.algorithm, justification=justification,
                               all_results=results, task=task, input_columns=input_cols,
                               output_columns=output_cols, best_model_path=best.model_path)

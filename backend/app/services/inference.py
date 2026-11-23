"""Resolve application-owned artifacts and run schema-aware inference."""
import json
import re
from pathlib import Path

import joblib
import pandas as pd
from sklearn.pipeline import Pipeline

from app.services import api_generator
from app.services.trainer import MODEL_DIR


def resolve_artifact(model, algorithm=None):
    root = MODEL_DIR.resolve()
    best = Path(model.best_model_path or f"model_{model.id}_best.pkl")
    match = re.match(rf"model_{model.id}_([0-9a-f]{{32}})_", best.name)
    metadata_name = (f"model_{model.id}_{match[1]}_metadata.json" if match
                     else f"model_{model.id}_metadata.json")
    metadata_file = (root / metadata_name).resolve()
    metadata = {}
    if metadata_file.parent == root and metadata_file.is_file():
        metadata = json.loads(metadata_file.read_text(encoding="utf-8"))
    best_algorithm = metadata.get("best_algorithm")
    if algorithm and algorithm != best_algorithm:
        if match:
            path = metadata.get("artifacts", {}).get(algorithm)
            if not path:
                raise ValueError("Unknown algorithm for this model")
            best = Path(path)
        else:
            if not re.fullmatch(r"[A-Za-z0-9_ -]{1,80}", algorithm):
                raise ValueError("Invalid algorithm")
            best = Path(f"model_{model.id}_{algorithm.replace(' ', '_')}.pkl")
    return model_artifact(model.id, best.name), best_algorithm


def model_artifact(model_id, filename):
    root = MODEL_DIR.resolve()
    candidate = (root / Path(filename).name).resolve()
    if (candidate.parent != root or candidate.suffix != ".pkl"
            or not candidate.name.startswith(f"model_{model_id}_") or not candidate.is_file()):
        raise FileNotFoundError("Trained model artifact is unavailable")
    return candidate


def api_manifest(api):
    if not api.file_path:
        return None
    root = api_generator.API_GENERATION_DIR.resolve()
    filename = Path(api.file_path).with_suffix(".json").name
    candidate = (root / filename).resolve()
    if candidate.parent == root and candidate.name.startswith(f"api_{api.model_id}_") and candidate.is_file():
        return json.loads(candidate.read_text(encoding="utf-8"))
    return None


def prediction_frame(records, columns):
    if not columns or not records or len(records) > 1000:
        raise ValueError("Prediction requires model columns and 1 to 1000 records")
    if any(not isinstance(record, dict) or not set(columns).issubset(record) for record in records):
        raise ValueError("Each record must contain every required input column")
    return pd.DataFrame(records, columns=columns)


def predict_records(path, columns, records):
    frame = prediction_frame(records, columns)
    model = joblib.load(path)
    if isinstance(model, Pipeline) and "columntransformer" in model.named_steps:
        branches = {name: cols for name, _, cols in model.named_steps["columntransformer"].transformers_}
        for column in branches.get("numeric", []):
            frame[column] = pd.to_numeric(frame[column], errors="raise").astype(float)
        for column in branches.get("categorical", []):
            frame[column] = frame[column].map(lambda value: str(value) if pd.notna(value) else float("nan"))
    return model.predict(frame).tolist()

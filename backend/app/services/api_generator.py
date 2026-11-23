"""Service for generating Flask API files from trained ML models."""
import json
import re
from pathlib import Path
from uuid import uuid4
from typing import List, Dict, Any


API_GENERATION_DIR = Path(__file__).resolve().parents[2] / "generated_apis"


class APIGenerator:
    """Generates Flask API files for trained models."""
    
    @staticmethod
    def generate_api(
        model_id: int,
        api_name: str,
        best_algorithm: str,
        model_path: str,
        input_columns: List[str],
        output_columns: List[str],
        task: str,
    ) -> Dict[str, Any]:
        """
        Generate a Flask API file for the trained model.
        
        Args:
            model_id: ID of the model
            api_name: Name for the generated API
            best_algorithm: Name of the best algorithm used
            model_path: Path to the trained model file (.pkl)
            input_columns: List of input column names
            output_columns: List of output column names
            task: Type of task (classification or regression)
            
        Returns:
            Dictionary with API info including file_path
        """
        
        # Generate unique API filename
        sanitized_name = re.sub(r"[^a-z0-9_-]+", "_", api_name.lower()).strip("_-")
        if not sanitized_name or len(sanitized_name) > 100:
            raise ValueError("Choose an API name with 1 to 100 filename characters")
        api_file_name = f"api_{model_id}_{sanitized_name}_{uuid4().hex}.py"
        api_file_path = API_GENERATION_DIR / api_file_name
        
        # Create Flask API template
        flask_api_code = APIGenerator._generate_flask_template(
            api_name=api_name,
            model_id=model_id,
            best_algorithm=best_algorithm,
            model_path=model_path,
            input_columns=input_columns,
            output_columns=output_columns,
            task=task,
        )
        
        # Write Flask API to file using UTF-8 encoding to avoid platform encoding errors
        API_GENERATION_DIR.mkdir(parents=True, exist_ok=True)
        manifest = {
            "model_path": Path(model_path).name,
            "input_columns": input_columns,
            "output_columns": output_columns,
        }
        try:
            with api_file_path.open("x", encoding="utf-8") as stream:
                stream.write(flask_api_code)
            api_file_path.with_suffix(".json").write_text(json.dumps(manifest), encoding="utf-8")
        except OSError:
            api_file_path.unlink(missing_ok=True)
            api_file_path.with_suffix(".json").unlink(missing_ok=True)
            raise
        return {
            "api_name": api_name,
            "file_path": str(api_file_path),
            "best_algorithm": best_algorithm,
        }

    @staticmethod
    def _generate_flask_template(
        api_name: str,
        model_id: int,
        best_algorithm: str,
        model_path: str,
        input_columns: List[str],
        output_columns: List[str],
        task: str,
    ) -> str:
        """Generate Flask API template code."""
        
        output_col_str = output_columns[0] if output_columns else "prediction"
        
        template = f'''"""Auto-generated Flask API for ML Model {model_id}."""
import os
import json
import joblib
import pandas as pd
import numpy as np
from flask import Flask, request, jsonify
from datetime import datetime
from sklearn.pipeline import Pipeline
import time

app = Flask(__name__)

# Configuration
MODEL_PATH = {model_path!r}
API_NAME = {api_name!r}
MODEL_ID = {model_id}
BEST_ALGORITHM = {best_algorithm!r}
TASK = {task!r}
INPUT_COLUMNS = {input_columns!r}
OUTPUT_COLUMN = {output_col_str!r}

# Load model
try:
    model = joblib.load(MODEL_PATH)
    print(f"Model loaded successfully from {{MODEL_PATH}}")
except Exception as e:
    print(f"Error loading model: {{e}}")
    model = None


@app.route("/health", methods=["GET"])
def health_check():
    """Health check endpoint."""
    return jsonify({{
        "status": "ok",
        "api_name": API_NAME,
        "model_id": MODEL_ID,
        "algorithm": BEST_ALGORITHM,
        "timestamp": datetime.utcnow().isoformat()
    }})


@app.route("/info", methods=["GET"])
def api_info():
    """Get API information."""
    return jsonify({{
        "api_name": API_NAME,
        "model_id": MODEL_ID,
        "algorithm": BEST_ALGORITHM,
        "task": TASK,
        "input_columns": INPUT_COLUMNS,
        "output_column": OUTPUT_COLUMN,
        "created_at": datetime.utcnow().isoformat()
    }})


@app.route("/predict", methods=["POST"])
def predict():
    """
    Make prediction on input data.
    
    Expected JSON format:
    {{
        "data": {{
            "column1": value1,
            "column2": value2,
            ...
        }}
    }}
    
    Or for batch predictions:
    {{
        "data": [
            {{"column1": value1, "column2": value2}},
            {{"column1": value1, "column2": value2}}
        ]
    }}
    """
    try:
        if model is None:
            return jsonify({{"error": "Model not loaded"}}), 500
        
        request_data = request.get_json()
        if not request_data or "data" not in request_data:
            return jsonify({{"error": "Invalid request format. Expected {{'data': ...}}"}}), 400
        
        data = request_data["data"]
        start_time = time.time()
        
        # Handle single prediction
        if isinstance(data, dict):
            df = pd.DataFrame([data])
        # Handle batch predictions
        elif isinstance(data, list) and 1 <= len(data) <= 1000 and all(isinstance(row, dict) for row in data):
            df = pd.DataFrame(data)
        else:
            return jsonify({{"error": "Data must be dict or list of dicts"}}), 400
        
        # Validate columns
        missing_cols = set(INPUT_COLUMNS) - set(df.columns)
        if missing_cols or (isinstance(data, list) and any(set(INPUT_COLUMNS) - row.keys() for row in data)):
            return jsonify({{
                "error": f"Missing required columns: {{', '.join(missing_cols)}}"
            }}), 400
        
        # Make prediction
        X = df[INPUT_COLUMNS].copy()
        if isinstance(model, Pipeline) and "columntransformer" in model.named_steps:
            branches = {{name: cols for name, _, cols in model.named_steps["columntransformer"].transformers_}}
            for column in branches.get("numeric", []):
                X[column] = pd.to_numeric(X[column], errors="raise").astype(float)
            for column in branches.get("categorical", []):
                X[column] = X[column].map(lambda value: str(value) if pd.notna(value) else float("nan"))
        predictions = model.predict(X)
        
        # Format response
        if isinstance(data, dict):
            result = {{"prediction": predictions[0].item() if hasattr(predictions[0], 'item') else predictions[0]}}
        else:
            result = {{"predictions": predictions.tolist()}}
        
        result["response_time_ms"] = (time.time() - start_time) * 1000
        result["task"] = TASK
        result["model_id"] = MODEL_ID
        
        return jsonify(result), 200
        
    except (TypeError, ValueError):
        return jsonify({{"error": "Invalid prediction values"}}), 422


@app.errorhandler(404)
def not_found(e):
    """404 handler."""
    return jsonify({{"error": "Endpoint not found"}}), 404


@app.errorhandler(500)
def internal_error(e):
    """500 handler."""
    return jsonify({{"error": "Internal server error"}}), 500


if __name__ == "__main__":
    print(f"Starting {{API_NAME}} API for Model {{MODEL_ID}}...")
    print(f"Algorithm: {{BEST_ALGORITHM}} | Task: {{TASK}}")
    print(f"Input columns: {{INPUT_COLUMNS}}")
    app.run(debug=False, host="127.0.0.1", port=5000)
'''
        return template

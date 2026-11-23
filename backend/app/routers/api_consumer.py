"""Run persisted models for saved API records and log measured durations."""
from time import perf_counter, thread_time
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import API, APIUsageLog
from app.services.inference import api_manifest, model_artifact, predict_records, resolve_artifact

router = APIRouter()


class APIPredictionRequest(BaseModel):
    """Request to make a prediction using a generated API."""
    api_id: int
    data: Dict[str, Any]  # Single prediction data point


class APIPredictionBatchRequest(BaseModel):
    """Request to make batch predictions using a generated API."""
    api_id: int
    data: List[Dict[str, Any]]  # Multiple prediction data points


class APIPredictionResponse(BaseModel):
    """Response from API prediction."""
    api_id: int
    prediction: Any
    response_time_ms: float


class APIPredictionBatchResponse(BaseModel):
    """Response from batch API prediction."""
    api_id: int
    predictions: List[Any]
    response_time_ms: float


def consume(api_id, records, db):
    api = db.get(API, api_id)
    if api is None:
        raise HTTPException(404, "API not found")
    start, cpu_start = perf_counter(), thread_time()
    try:
        manifest = api_manifest(api)
        if manifest:
            path = model_artifact(api.model_id, manifest["model_path"])
            columns = manifest["input_columns"]
        else:
            path, _ = resolve_artifact(api.model)
            columns = api.model.input_columns
        result = predict_records(path, columns, records)
        success = True
    except FileNotFoundError:
        success, result = False, HTTPException(409, "Trained model artifact is unavailable")
    except (TypeError, ValueError):
        success, result = False, HTTPException(422, "Invalid prediction values or incompatible model. Retrain if needed.")
    duration = (perf_counter() - start) * 1000
    cpu_ms = (thread_time() - cpu_start) * 1000
    api = db.query(API).populate_existing().filter_by(id=api_id).with_for_update().one()
    previous = api.total_requests or 0
    api.total_requests = previous + 1
    api.successful_requests = (api.successful_requests or 0) + int(success)
    api.failed_requests = (api.failed_requests or 0) + int(not success)
    api.total_cpu_time = (api.total_cpu_time or 0) + cpu_ms / 1000
    api.average_response_time = ((api.average_response_time or 0) * previous + duration) / api.total_requests
    db.add(APIUsageLog(api_id=api_id, success=int(success), response_time_ms=duration,
                       cpu_time_ms=cpu_ms, error_message=None if success else result.detail))
    db.commit()
    if not success:
        raise result
    return result, duration


@router.post("/predict", response_model=APIPredictionResponse)
def predict_with_api(request: APIPredictionRequest, db: Session = Depends(get_db)):
    predictions, duration = consume(request.api_id, [request.data], db)
    return APIPredictionResponse(api_id=request.api_id, prediction=predictions[0],
                                 response_time_ms=duration)


@router.post("/predict-batch", response_model=APIPredictionBatchResponse)
def predict_batch_with_api(request: APIPredictionBatchRequest, db: Session = Depends(get_db)):
    predictions, duration = consume(request.api_id, request.data, db)
    return APIPredictionBatchResponse(api_id=request.api_id, predictions=predictions,
                                      response_time_ms=duration)

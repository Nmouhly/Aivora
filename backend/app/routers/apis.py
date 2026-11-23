"""Router for API management and monitoring."""
from fastapi import APIRouter, HTTPException, Depends, status
from sqlalchemy.orm import Session
from typing import List
from datetime import UTC, datetime
from pathlib import Path
from app.database.models import API, APIUsageLog, Model, ModelPredictionLog
from app.database.connection import get_db
from app.schemas.api import (
    APICreate,
    APIResponse,
    APIDetailResponse,
    APIListResponse,
    DashboardStats,
)
from app.services.api_generator import APIGenerator
from app.services.inference import api_manifest, resolve_artifact
from sqlalchemy.exc import IntegrityError
import logging

logger = logging.getLogger("ml-platform.routers.apis")

router = APIRouter()


@router.post("/create", response_model=APIDetailResponse, status_code=status.HTTP_201_CREATED)
async def create_api(
    payload: APICreate,
    db: Session = Depends(get_db)
):
    """
    Create and generate a Flask API from a trained model.
    This should be called after model training is complete.
    """
    # Check if model exists
    model = db.query(Model).filter(Model.id == payload.model_id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    
    # Check if model has been trained (has input/output columns)
    if not model.input_columns or not model.output_columns:
        raise HTTPException(status_code=400, detail="Model must be trained before creating API")
    
    # Generate API using the service
    try:
        model_path, best_algo = resolve_artifact(model)
        if not best_algo:
            raise ValueError("Missing training metadata. Retrain this model.")
        api_info = APIGenerator.generate_api(
            model_id=model.id,
            api_name=payload.api_name or f"API-{model.id}",
            best_algorithm=best_algo,
            model_path=str(model_path),
            input_columns=model.input_columns,
            output_columns=model.output_columns,
            task=model.task or "classification",
        )
    except FileNotFoundError as exc:
        raise HTTPException(409, str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    
    # Store API metadata in database
    db_api = API(
        model_id=payload.model_id,
        api_name=api_info["api_name"],
        description=payload.description,
        best_algorithm=api_info["best_algorithm"],
        file_path=api_info["file_path"],
        created_at=datetime.now(UTC).replace(tzinfo=None),
    )
    
    generated = Path(api_info["file_path"])
    try:
        db.add(db_api)
        db.commit()
    except IntegrityError as ie:
        db.rollback()
        generated.unlink(missing_ok=True)
        generated.with_suffix(".json").unlink(missing_ok=True)
        logger.error("IntegrityError creating API: %s", ie)
        raise HTTPException(status_code=400, detail="API name already exists")
    except Exception as e:
        db.rollback()
        generated.unlink(missing_ok=True)
        generated.with_suffix(".json").unlink(missing_ok=True)
        logger.exception("Could not save API metadata")
        raise HTTPException(500, "Could not save API metadata") from e
    
    return APIDetailResponse(
        id=db_api.id,
        model_id=db_api.model_id,
        api_name=db_api.api_name,
        description=db_api.description,
        best_algorithm=db_api.best_algorithm,
        created_at=db_api.created_at,
        version=db_api.version,
        file_path=db_api.file_path,
        metrics={
            "total_requests": db_api.total_requests,
            "successful_requests": db_api.successful_requests,
            "failed_requests": db_api.failed_requests,
            "total_cpu_time": db_api.total_cpu_time,
            "total_memory_used": db_api.total_memory_used,
            "average_response_time": db_api.average_response_time,
        }
    )


@router.get("/", response_model=APIListResponse)
async def list_apis(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100
):
    """List all generated APIs with pagination."""
    apis = db.query(API).offset(skip).limit(limit).all()
    total = db.query(API).count()
    
    api_responses = []
    for api in apis:
        api_responses.append(APIResponse(
            id=api.id,
            model_id=api.model_id,
            api_name=api.api_name,
            description=api.description,
            best_algorithm=api.best_algorithm,
            created_at=api.created_at,
            version=api.version,
            metrics={
                "total_requests": api.total_requests,
                "successful_requests": api.successful_requests,
                "failed_requests": api.failed_requests,
                "total_cpu_time": api.total_cpu_time,
                "total_memory_used": api.total_memory_used,
                "average_response_time": api.average_response_time,
            }
        ))
    
    return APIListResponse(apis=api_responses, total=total)


@router.get("/{api_id}", response_model=APIDetailResponse)
async def get_api_details(
    api_id: int,
    db: Session = Depends(get_db)
):
    """Get detailed information about a specific API."""
    api = db.query(API).filter(API.id == api_id).first()
    if not api:
        raise HTTPException(status_code=404, detail="API not found")
    
    manifest = api_manifest(api)
    input_cols = manifest["input_columns"] if manifest else api.model.input_columns
    output_cols = manifest["output_columns"] if manifest else api.model.output_columns

    return APIDetailResponse(
        id=api.id,
        model_id=api.model_id,
        api_name=api.api_name,
        description=api.description,
        best_algorithm=api.best_algorithm,
        created_at=api.created_at,
        version=api.version,
        file_path=api.file_path,
        input_columns=input_cols,
        output_columns=output_cols,
        metrics={
            "total_requests": api.total_requests or 0,
            "successful_requests": api.successful_requests or 0,
            "failed_requests": api.failed_requests or 0,
            "total_cpu_time": api.total_cpu_time or 0.0,
            "total_memory_used": api.total_memory_used or 0.0,
            "average_response_time": api.average_response_time or 0.0,
        }
    )


@router.get("/stats/dashboard")
async def get_dashboard_stats(db: Session = Depends(get_db)):
    """Get overall dashboard statistics - OPTIMIZED."""
    from sqlalchemy import func
    
    # Basic counts
    total_models = db.query(Model).count()
    total_apis = db.query(API).count()
    
    # Modèles avec best_model_path (équivalent à "trained")
    trained_models = db.query(Model).filter(Model.best_model_path.isnot(None)).count()
    
    # Total predictions
    api_predictions = db.query(APIUsageLog).count()
    model_predictions = db.query(ModelPredictionLog).count()
    total_predictions = api_predictions + model_predictions
    
    # Success rate
    successful_api = db.query(APIUsageLog).filter(APIUsageLog.success == 1).count()
    successful_model = db.query(ModelPredictionLog).filter(ModelPredictionLog.success == 1).count()
    total_successful = successful_api + successful_model
    success_rate = (total_successful / total_predictions * 100) if total_predictions > 0 else 0
    
    # Average response time
    api_logs = db.query(APIUsageLog.response_time_ms).filter(APIUsageLog.response_time_ms.isnot(None)).all()
    model_logs = db.query(ModelPredictionLog.response_time_ms).filter(ModelPredictionLog.response_time_ms.isnot(None)).all()
    all_response_times = [log[0] for log in api_logs + model_logs if log[0]]
    avg_response_time = sum(all_response_times) / len(all_response_times) if all_response_times else 0.0
    
    # 5 most recent models with path (trained)
    top_models_query = db.query(Model).filter(
        Model.best_model_path.isnot(None)
    ).order_by(Model.created_at.desc()).limit(5).all()
    
    top_models = [
        {
            "id": m.id,
            "name": m.name,
            "task": m.task or "classification",
            "created_at": m.created_at.isoformat() if m.created_at else None,
        } for m in top_models_query
    ]
    
    # 5 most recent models
    recent_models_query = db.query(Model).order_by(Model.created_at.desc()).limit(5).all()
    
    recent_models = [
        {
            "id": m.id,
            "name": m.name,
            "task": m.task or "classification",
            "created_at": m.created_at.isoformat() if m.created_at else None,
            "has_model": m.best_model_path is not None
        } for m in recent_models_query
    ]
    
    # Most used APIs
    most_used_apis_query = db.query(API).filter(
        API.successful_requests > 0
    ).order_by(API.successful_requests.desc()).limit(5).all()
    
    most_used_apis = [
        {
            "id": api.id,
            "name": api.api_name,
            "successful_requests": api.successful_requests
        } for api in most_used_apis_query
    ]
    
    return {
        "total_models": total_models,
        "total_apis": total_apis,
        "total_predictions": total_predictions,
        "avg_response_time_ms": round(avg_response_time, 2),
        "trained_models": trained_models,
        "success_rate": round(success_rate, 2) if success_rate >= 90 else None,
        "top_models": top_models,
        "recent_models": recent_models,
        "most_used_apis": most_used_apis,
    }
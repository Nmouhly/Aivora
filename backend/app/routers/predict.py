from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import Model, ModelPredictionLog
from app.schemas.predict import PredictRequest, PredictResponse
from app.services.inference import predict_records, resolve_artifact

router = APIRouter()


@router.post("/", response_model=PredictResponse)
def predict(req: PredictRequest, db: Session = Depends(get_db)):
    model = db.get(Model, req.model_id)
    if model is None:
        raise HTTPException(404, "Model not found")
    columns = model.input_columns or []
    if not columns or any(len(row) != len(columns) for row in req.input_data):
        raise HTTPException(422, "Prediction rows must match the model input columns")
    from time import perf_counter
    start = perf_counter()
    try:
        path, _ = resolve_artifact(model, req.algorithm)
        predictions = predict_records(path, columns, [dict(zip(columns, row)) for row in req.input_data])
    except FileNotFoundError as exc:
        raise HTTPException(409, str(exc)) from exc
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, "Invalid prediction values or incompatible model. Retrain if needed.") from exc
    db.add(ModelPredictionLog(model_id=model.id, success=1,
                              response_time_ms=(perf_counter() - start) * 1000))
    db.commit()
    return PredictResponse(predictions=predictions)

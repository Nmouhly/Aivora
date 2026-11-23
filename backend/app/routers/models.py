from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import Model
from app.schemas.model import ModelCreate, ModelInfo
from app.services.csv_storage import save_csv

router = APIRouter()


@router.post("/", response_model=ModelInfo, status_code=status.HTTP_201_CREATED)
def create_model(payload: ModelCreate, db: Session = Depends(get_db)):
    model = Model(name=payload.name, description=payload.description)
    db.add(model)
    db.commit()
    db.refresh(model)
    return ModelInfo(id=str(model.id), name=model.name, description=model.description,
                     created_at=model.created_at.isoformat())


@router.post("/{model_id}/upload_csv")
def upload_csv(model_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    if db.get(Model, model_id) is None:
        raise HTTPException(404, "Model not found")
    try:
        save_csv(model_id, file.file)
    except OverflowError as exc:
        raise HTTPException(413, str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    return {"status": "uploaded"}


@router.get("/list")
def list_models(db: Session = Depends(get_db)):
    rows = db.query(Model).order_by(Model.created_at.desc()).all()
    return {"db_models": [
        {"id": model.id, "name": model.name, "task": model.task,
         "input_columns": model.input_columns, "output_columns": model.output_columns,
         "created_at": model.created_at.isoformat() if model.created_at else None}
        for model in rows
    ], "in_memory_models": []}

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import Model
from app.schemas.training import TrainingSummary
from app.services.csv_storage import csv_path, read_csv
from app.services.trainer import Trainer

router = APIRouter()


class AnalyzeRequest(BaseModel):
    model_id: int


class AnalyzeResponse(BaseModel):
    n_rows: int
    n_columns: int
    columns: list[str]


class TrainRequest(AnalyzeRequest):
    task: Literal["classification", "regression"]
    input_columns: list[str]
    output_columns: list[str]


def get_dataset(model_id, db):
    model = db.get(Model, model_id)
    if model is None:
        raise HTTPException(404, "Model not found")
    try:
        return model, read_csv(csv_path(model_id))
    except FileNotFoundError as exc:
        raise HTTPException(409, "Upload a CSV for this model first") from exc
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.post("/analyze", response_model=AnalyzeResponse)
def analyze(request: AnalyzeRequest, db: Session = Depends(get_db)):
    _, frame = get_dataset(request.model_id, db)
    return AnalyzeResponse(n_rows=len(frame), n_columns=len(frame.columns),
                           columns=frame.columns.tolist())


@router.post("/train", response_model=TrainingSummary)
def train(req: TrainRequest, db: Session = Depends(get_db)):
    model, frame = get_dataset(req.model_id, db)
    try:
        summary = Trainer().train(req.model_id, req.task, req.input_columns, req.output_columns, frame)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    model.task = req.task
    model.input_columns = req.input_columns
    model.output_columns = req.output_columns
    model.best_model_path = summary.best_model_path
    db.commit()
    return summary

from pydantic import BaseModel
from typing import List, Any

class PredictRequest(BaseModel):
    model_id: int
    algorithm: str
    input_data: List[List[str | float | int | bool | None]]  # liste de lignes à prédire

class PredictResponse(BaseModel):
    predictions: List[Any]

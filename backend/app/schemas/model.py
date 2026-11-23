# schemas/model.py
from pydantic import BaseModel, Field
from typing import List, Optional


class ModelCreate(BaseModel):
    name: str = Field(min_length=1, max_length=191)
    description: str


class ModelInfo(BaseModel):
    id: str
    name: str
    description: str
    created_at: str


class ColumnSelection(BaseModel):
    inputs: List[str]
    outputs: List[str]

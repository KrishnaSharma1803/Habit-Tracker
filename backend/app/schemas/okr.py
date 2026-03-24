from pydantic import BaseModel, Field


class KeyResultCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    target_value: float = Field(gt=0)
    current_value: float = Field(default=0.0, ge=0)
    unit: str = ""


class KeyResultUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    target_value: float | None = Field(default=None, gt=0)
    current_value: float | None = Field(default=None, ge=0)
    unit: str | None = None


class KeyResultResponse(BaseModel):
    id: str
    objective_id: str
    title: str
    target_value: float
    current_value: float
    unit: str
    progress: float  # computed field: current/target * 100

    model_config = {"from_attributes": True}


class ObjectiveCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    period: str = "quarterly"
    start_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    key_results: list[KeyResultCreate] = []


class ObjectiveUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    period: str | None = None
    start_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    is_active: bool | None = None


class ObjectiveResponse(BaseModel):
    id: str
    title: str
    description: str | None
    period: str
    start_date: str
    end_date: str
    is_active: bool
    key_results: list[KeyResultResponse] = []
    overall_progress: float  # average of key result progresses

    model_config = {"from_attributes": True}

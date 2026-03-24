from pydantic import BaseModel, Field


class HabitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    category: str = "custom"
    frequency: str = "daily"
    target_value: float = Field(default=1.0, gt=0)
    unit: str = "times"
    color: str = Field(default="#6366f1", pattern=r"^#[0-9a-fA-F]{6}$")


class HabitUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    category: str | None = None
    frequency: str | None = None
    target_value: float | None = Field(default=None, gt=0)
    unit: str | None = None
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    is_active: bool | None = None
    sort_order: int | None = None


class HabitResponse(BaseModel):
    id: str
    name: str
    description: str | None
    category: str
    frequency: str
    target_value: float
    unit: str
    color: str
    is_active: bool
    sort_order: int
    created_at: str

    model_config = {"from_attributes": True}


class HabitLogCreate(BaseModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    value: float = Field(default=1.0, ge=0)
    notes: str | None = None


class HabitLogResponse(BaseModel):
    id: str
    habit_id: str
    date: str
    value: float
    notes: str | None
    created_at: str

    model_config = {"from_attributes": True}


class BulkCheckinItem(BaseModel):
    habit_id: str
    value: float = Field(default=1.0, ge=0)
    notes: str | None = None


class BulkCheckinRequest(BaseModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    items: list[BulkCheckinItem]

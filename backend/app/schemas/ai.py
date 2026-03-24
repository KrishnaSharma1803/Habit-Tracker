from pydantic import BaseModel, Field


# ── Input ────────────────────────────────────────────────────

class AIGenerateRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=2000, description="User's life goal or intent")


# ── Structured AI output pieces ──────────────────────────────

class AIHabit(BaseModel):
    name: str
    description: str
    category: str  # health, productivity, finance, learning, mindfulness, custom
    frequency: str  # daily, weekly, monthly
    target_value: float = 1.0
    unit: str = "times"
    color: str = "#6366f1"
    priority: str = "medium"  # high, medium, low


class AIKeyResult(BaseModel):
    title: str
    target_value: float
    unit: str = ""


class AIObjective(BaseModel):
    title: str
    description: str
    period: str  # quarterly, monthly, annual
    key_results: list[AIKeyResult]


class AIMilestone(BaseModel):
    title: str
    target_date: str  # relative like "Week 2", "Month 1"
    description: str


class AIPlanData(BaseModel):
    goal_summary: str
    reasoning: str
    habits: list[AIHabit]
    objectives: list[AIObjective]
    milestones: list[AIMilestone]
    weekly_schedule: dict[str, list[str]]  # day -> list of habit names
    coaching_notes: str


# ── API responses ────────────────────────────────────────────

class AIPlanResponse(BaseModel):
    id: str
    user_prompt: str
    parsed_goal: str
    plan: AIPlanData
    status: str
    version: int
    created_at: str

    model_config = {"from_attributes": True}


class AIPlanListItem(BaseModel):
    id: str
    user_prompt: str
    parsed_goal: str
    status: str
    version: int
    created_at: str

    model_config = {"from_attributes": True}


class AIApplyResponse(BaseModel):
    message: str
    habits_created: int
    objectives_created: int


class AICoachingRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)


class AICoachingResponse(BaseModel):
    response: str
    suggestions: list[str] = []

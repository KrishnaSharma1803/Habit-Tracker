from pydantic import BaseModel


class DashboardStats(BaseModel):
    total_habits: int
    active_habits: int
    today_completion_rate: float  # 0-100
    current_streak: int  # consecutive days with all habits completed
    best_streak: int
    weekly_completion_rate: float
    monthly_completion_rate: float


class HabitStreak(BaseModel):
    habit_id: str
    habit_name: str
    current_streak: int
    best_streak: int
    total_completions: int
    completion_rate: float  # 0-100


class DailySnapshot(BaseModel):
    date: str
    total_habits: int
    completed: int
    completion_rate: float


class MonthlyReport(BaseModel):
    month: str  # YYYY-MM
    total_habits: int
    avg_daily_completion_rate: float
    best_day: str
    worst_day: str
    habit_streaks: list[HabitStreak]
    daily_snapshots: list[DailySnapshot]
    improvement_vs_last_month: float | None

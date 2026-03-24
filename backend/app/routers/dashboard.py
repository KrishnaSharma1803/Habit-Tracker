from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..middleware.auth import get_current_user
from ..models.user import User
from ..schemas.dashboard import DashboardStats, HabitStreak, MonthlyReport
from ..services.dashboard_service import (
    get_dashboard_stats,
    get_habit_streaks,
    get_monthly_report,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_dashboard_stats(db, current_user.id)


@router.get("/streaks", response_model=list[HabitStreak])
def streaks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_habit_streaks(db, current_user.id)


@router.get("/report", response_model=MonthlyReport)
def monthly_report(
    year: int = Query(default=None),
    month: int = Query(default=None, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = date.today()
    if year is None:
        year = today.year
    if month is None:
        month = today.month
    return get_monthly_report(db, current_user.id, year, month)

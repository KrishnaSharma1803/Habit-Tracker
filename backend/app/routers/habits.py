from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..middleware.auth import get_current_user
from ..models.user import User
from ..models.habit import Habit, HabitLog
from ..schemas.habit import (
    HabitCreate, HabitUpdate, HabitResponse,
    HabitLogCreate, HabitLogResponse,
    BulkCheckinRequest,
)

router = APIRouter(prefix="/habits", tags=["Habits"])


@router.get("", response_model=list[HabitResponse])
def list_habits(
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Habit).filter(Habit.user_id == current_user.id)
    if active_only:
        query = query.filter(Habit.is_active == True)
    habits = query.order_by(Habit.sort_order, Habit.created_at).all()
    return [_habit_to_response(h) for h in habits]


@router.post("", response_model=HabitResponse, status_code=status.HTTP_201_CREATED)
def create_habit(
    payload: HabitCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = Habit(
        user_id=current_user.id,
        name=payload.name,
        description=payload.description,
        category=payload.category,
        frequency=payload.frequency,
        target_value=payload.target_value,
        unit=payload.unit,
        color=payload.color,
    )
    db.add(habit)
    db.commit()
    db.refresh(habit)
    return _habit_to_response(habit)


@router.get("/logs-by-date", response_model=list[HabitLogResponse])
def get_logs_by_date(
    date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all habit logs for the current user on a specific date."""
    habit_ids = [
        h.id for h in
        db.query(Habit.id).filter(Habit.user_id == current_user.id, Habit.is_active == True).all()
    ]
    if not habit_ids:
        return []
    logs = db.query(HabitLog).filter(
        HabitLog.habit_id.in_(habit_ids),
        HabitLog.date == date,
    ).all()
    return [_log_to_response(l) for l in logs]


@router.post("/bulk-checkin", response_model=list[HabitLogResponse], status_code=status.HTTP_201_CREATED)
def bulk_checkin(
    payload: BulkCheckinRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit multiple habit logs in a single request."""
    user_habit_ids = {
        h.id for h in
        db.query(Habit.id).filter(Habit.user_id == current_user.id).all()
    }
    results = []
    for item in payload.items:
        if item.habit_id not in user_habit_ids:
            continue
        existing = db.query(HabitLog).filter(
            HabitLog.habit_id == item.habit_id,
            HabitLog.date == payload.date,
        ).first()
        if existing:
            existing.value = item.value
            existing.notes = item.notes
            db.flush()
            results.append(existing)
        else:
            log = HabitLog(
                habit_id=item.habit_id,
                date=payload.date,
                value=item.value,
                notes=item.notes,
            )
            db.add(log)
            db.flush()
            results.append(log)
    db.commit()
    return [_log_to_response(l) for l in results]


@router.get("/{habit_id}", response_model=HabitResponse)
def get_habit(
    habit_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = _get_user_habit(db, habit_id, current_user.id)
    return _habit_to_response(habit)


@router.patch("/{habit_id}", response_model=HabitResponse)
def update_habit(
    habit_id: str,
    payload: HabitUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = _get_user_habit(db, habit_id, current_user.id)
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(habit, key, value)
    db.commit()
    db.refresh(habit)
    return _habit_to_response(habit)


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(
    habit_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = _get_user_habit(db, habit_id, current_user.id)
    db.delete(habit)
    db.commit()


@router.post("/{habit_id}/logs", response_model=HabitLogResponse, status_code=status.HTTP_201_CREATED)
def log_habit(
    habit_id: str,
    payload: HabitLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = _get_user_habit(db, habit_id, current_user.id)

    existing = db.query(HabitLog).filter(
        HabitLog.habit_id == habit.id,
        HabitLog.date == payload.date,
    ).first()

    if existing:
        existing.value = payload.value
        existing.notes = payload.notes
        db.commit()
        db.refresh(existing)
        return _log_to_response(existing)

    log = HabitLog(
        habit_id=habit.id,
        date=payload.date,
        value=payload.value,
        notes=payload.notes,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return _log_to_response(log)


@router.get("/{habit_id}/logs", response_model=list[HabitLogResponse])
def list_habit_logs(
    habit_id: str,
    start_date: str | None = None,
    end_date: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_user_habit(db, habit_id, current_user.id)
    query = db.query(HabitLog).filter(HabitLog.habit_id == habit_id)
    if start_date:
        query = query.filter(HabitLog.date >= start_date)
    if end_date:
        query = query.filter(HabitLog.date <= end_date)
    logs = query.order_by(HabitLog.date.desc()).all()
    return [_log_to_response(l) for l in logs]


@router.delete("/{habit_id}/logs/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit_log(
    habit_id: str,
    log_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_user_habit(db, habit_id, current_user.id)
    log = db.query(HabitLog).filter(HabitLog.id == log_id, HabitLog.habit_id == habit_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Log not found")
    db.delete(log)
    db.commit()


def _get_user_habit(db: Session, habit_id: str, user_id: str) -> Habit:
    habit = db.query(Habit).filter(Habit.id == habit_id, Habit.user_id == user_id).first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    return habit


def _habit_to_response(habit: Habit) -> HabitResponse:
    return HabitResponse(
        id=habit.id,
        name=habit.name,
        description=habit.description,
        category=habit.category,
        frequency=habit.frequency,
        target_value=habit.target_value,
        unit=habit.unit,
        color=habit.color,
        is_active=habit.is_active,
        sort_order=habit.sort_order,
        created_at=str(habit.created_at),
    )


def _log_to_response(log: HabitLog) -> HabitLogResponse:
    return HabitLogResponse(
        id=log.id,
        habit_id=log.habit_id,
        date=log.date,
        value=log.value,
        notes=log.notes,
        created_at=str(log.created_at),
    )

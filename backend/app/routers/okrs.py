from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..middleware.auth import get_current_user
from ..models.user import User
from ..models.okr import Objective, KeyResult
from ..schemas.okr import (
    ObjectiveCreate, ObjectiveUpdate, ObjectiveResponse,
    KeyResultCreate, KeyResultUpdate, KeyResultResponse,
)

router = APIRouter(prefix="/okrs", tags=["OKRs"])


# ── Objectives ──────────────────────────────────────────────

@router.get("", response_model=list[ObjectiveResponse])
def list_objectives(
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Objective).filter(Objective.user_id == current_user.id)
    if active_only:
        query = query.filter(Objective.is_active == True)
    objectives = query.order_by(Objective.created_at.desc()).all()
    return [_objective_to_response(o) for o in objectives]


@router.post("", response_model=ObjectiveResponse, status_code=status.HTTP_201_CREATED)
def create_objective(
    payload: ObjectiveCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    objective = Objective(
        user_id=current_user.id,
        title=payload.title,
        description=payload.description,
        period=payload.period,
        start_date=payload.start_date,
        end_date=payload.end_date,
    )
    db.add(objective)
    db.flush()

    for kr_data in payload.key_results:
        kr = KeyResult(
            objective_id=objective.id,
            title=kr_data.title,
            target_value=kr_data.target_value,
            current_value=kr_data.current_value,
            unit=kr_data.unit,
        )
        db.add(kr)

    db.commit()
    db.refresh(objective)
    return _objective_to_response(objective)


@router.get("/{objective_id}", response_model=ObjectiveResponse)
def get_objective(
    objective_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    objective = _get_user_objective(db, objective_id, current_user.id)
    return _objective_to_response(objective)


@router.patch("/{objective_id}", response_model=ObjectiveResponse)
def update_objective(
    objective_id: str,
    payload: ObjectiveUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    objective = _get_user_objective(db, objective_id, current_user.id)
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(objective, key, value)
    db.commit()
    db.refresh(objective)
    return _objective_to_response(objective)


@router.delete("/{objective_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_objective(
    objective_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    objective = _get_user_objective(db, objective_id, current_user.id)
    db.delete(objective)
    db.commit()


# ── Key Results ─────────────────────────────────────────────

@router.post("/{objective_id}/key-results", response_model=KeyResultResponse, status_code=status.HTTP_201_CREATED)
def add_key_result(
    objective_id: str,
    payload: KeyResultCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_user_objective(db, objective_id, current_user.id)
    kr = KeyResult(
        objective_id=objective_id,
        title=payload.title,
        target_value=payload.target_value,
        current_value=payload.current_value,
        unit=payload.unit,
    )
    db.add(kr)
    db.commit()
    db.refresh(kr)
    return _kr_to_response(kr)


@router.patch("/{objective_id}/key-results/{kr_id}", response_model=KeyResultResponse)
def update_key_result(
    objective_id: str,
    kr_id: str,
    payload: KeyResultUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_user_objective(db, objective_id, current_user.id)
    kr = db.query(KeyResult).filter(KeyResult.id == kr_id, KeyResult.objective_id == objective_id).first()
    if not kr:
        raise HTTPException(status_code=404, detail="Key Result not found")
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(kr, key, value)
    db.commit()
    db.refresh(kr)
    return _kr_to_response(kr)


@router.delete("/{objective_id}/key-results/{kr_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_key_result(
    objective_id: str,
    kr_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_user_objective(db, objective_id, current_user.id)
    kr = db.query(KeyResult).filter(KeyResult.id == kr_id, KeyResult.objective_id == objective_id).first()
    if not kr:
        raise HTTPException(status_code=404, detail="Key Result not found")
    db.delete(kr)
    db.commit()


# ── Helpers ─────────────────────────────────────────────────

def _get_user_objective(db: Session, objective_id: str, user_id: str) -> Objective:
    obj = db.query(Objective).filter(Objective.id == objective_id, Objective.user_id == user_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Objective not found")
    return obj


def _kr_to_response(kr: KeyResult) -> KeyResultResponse:
    progress = (kr.current_value / kr.target_value * 100) if kr.target_value > 0 else 0
    return KeyResultResponse(
        id=kr.id,
        objective_id=kr.objective_id,
        title=kr.title,
        target_value=kr.target_value,
        current_value=kr.current_value,
        unit=kr.unit,
        progress=round(min(progress, 100), 1),
    )


def _objective_to_response(obj: Objective) -> ObjectiveResponse:
    kr_responses = [_kr_to_response(kr) for kr in obj.key_results]
    overall = sum(kr.progress for kr in kr_responses) / max(len(kr_responses), 1)
    return ObjectiveResponse(
        id=obj.id,
        title=obj.title,
        description=obj.description,
        period=obj.period,
        start_date=obj.start_date,
        end_date=obj.end_date,
        is_active=obj.is_active,
        key_results=kr_responses,
        overall_progress=round(overall, 1),
    )

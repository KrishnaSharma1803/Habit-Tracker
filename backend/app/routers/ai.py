import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..middleware.auth import get_current_user
from ..models.user import User
from ..models.ai_plan import AIPlan
from ..schemas.ai import (
    AIGenerateRequest,
    AIPlanResponse,
    AIPlanListItem,
    AIPlanData,
    AIApplyResponse,
    AICoachingRequest,
    AICoachingResponse,
)
from ..services.ai_service import generate_plan, apply_plan, get_coaching_response
from ..middleware.rate_limit import ai_rate_limiter

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["AI Agent"])


# ── Generate Plan ────────────────────────────────────────────

@router.post("/generate-plan", response_model=AIPlanResponse, status_code=status.HTTP_201_CREATED)
def ai_generate_plan(
    payload: AIGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    INPUT LAYER: Parse user intent → AI REASONING LAYER: Generate structured plan.
    Plan is stored as 'pending' — user must explicitly apply it.
    """
    try:
        ai_rate_limiter.check(current_user.id)
        plan_data, ai_plan = generate_plan(db, current_user.id, payload.prompt)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
    except Exception:
        logger.exception("AI plan generation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate plan. Please try again.",
        )

    return _plan_to_response(ai_plan, plan_data)


# ── List Plans ───────────────────────────────────────────────

@router.get("/plans", response_model=list[AIPlanListItem])
def list_plans(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    plans = (
        db.query(AIPlan)
        .filter(AIPlan.user_id == current_user.id)
        .order_by(AIPlan.created_at.desc())
        .all()
    )
    return [
        AIPlanListItem(
            id=p.id,
            user_prompt=p.user_prompt,
            parsed_goal=p.parsed_goal,
            status=p.status,
            version=p.version,
            created_at=str(p.created_at),
        )
        for p in plans
    ]


# ── Get Single Plan ─────────────────────────────────────────

@router.get("/plans/{plan_id}", response_model=AIPlanResponse)
def get_plan(
    plan_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ai_plan = (
        db.query(AIPlan)
        .filter(AIPlan.id == plan_id, AIPlan.user_id == current_user.id)
        .first()
    )
    if not ai_plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    plan_data = AIPlanData.model_validate_json(ai_plan.plan_json)
    return _plan_to_response(ai_plan, plan_data)


# ── Apply Plan (ACTION LAYER) ───────────────────────────────

@router.post("/plans/{plan_id}/apply", response_model=AIApplyResponse)
def ai_apply_plan(
    plan_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    ACTION LAYER: Apply a pending plan — creates real Habits and OKRs.
    Safety: only pending plans can be applied; duplicates are skipped.
    """
    try:
        result = apply_plan(db, current_user.id, plan_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return AIApplyResponse(
        message="Plan applied successfully!",
        habits_created=result["habits_created"],
        objectives_created=result["objectives_created"],
    )


# ── Reject Plan ─────────────────────────────────────────────

@router.post("/plans/{plan_id}/reject")
def ai_reject_plan(
    plan_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ai_plan = (
        db.query(AIPlan)
        .filter(AIPlan.id == plan_id, AIPlan.user_id == current_user.id)
        .first()
    )
    if not ai_plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    if ai_plan.status != "pending":
        raise HTTPException(status_code=400, detail="Only pending plans can be rejected")

    ai_plan.status = "rejected"
    db.commit()
    return {"message": "Plan rejected"}


# ── AI Coaching ──────────────────────────────────────────────

@router.post("/coach", response_model=AICoachingResponse)
def ai_coach(
    payload: AICoachingRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Context-aware AI coaching based on user's current habits and progress."""
    try:
        ai_rate_limiter.check(current_user.id)
        result = get_coaching_response(db, current_user.id, payload.question)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
    except Exception:
        logger.exception("AI coaching failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Coaching unavailable. Please try again.",
        )

    return AICoachingResponse(
        response=result.get("response", ""),
        suggestions=result.get("suggestions", []),
    )


# ── Helpers ──────────────────────────────────────────────────

def _plan_to_response(ai_plan: AIPlan, plan_data: AIPlanData) -> AIPlanResponse:
    return AIPlanResponse(
        id=ai_plan.id,
        user_prompt=ai_plan.user_prompt,
        parsed_goal=ai_plan.parsed_goal,
        plan=plan_data,
        status=ai_plan.status,
        version=ai_plan.version,
        created_at=str(ai_plan.created_at),
    )

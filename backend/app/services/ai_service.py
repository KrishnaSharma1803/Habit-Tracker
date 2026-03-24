"""
AI Service — the reasoning layer.

Responsibilities:
  1. Build context from user history (habits, OKRs, streaks)
  2. Call OpenAI with a structured system prompt
  3. Parse strict JSON output into AIPlanData
  4. Apply an approved plan by creating Habits + Objectives in the DB
"""

import json
import logging
from datetime import date, datetime, timedelta, timezone

from openai import AuthenticationError, BadRequestError, OpenAI, OpenAIError, RateLimitError
from sqlalchemy.orm import Session

from ..config import settings
from ..models.habit import Habit
from ..models.okr import Objective, KeyResult
from ..models.ai_plan import AIPlan
from ..schemas.ai import AIPlanData

logger = logging.getLogger(__name__)

# ── colour palette for generated habits ─────────────────────
_CATEGORY_COLORS = {
    "health": "#10b981",
    "productivity": "#6366f1",
    "finance": "#f59e0b",
    "learning": "#3b82f6",
    "mindfulness": "#8b5cf6",
    "custom": "#6366f1",
}

# ── System prompt ────────────────────────────────────────────

SYSTEM_PROMPT = """You are an elite AI Life Strategist and Productivity Architect.

Your job: take a user's life goal and produce a **concrete, actionable execution plan** with habits, OKRs, milestones, and a weekly schedule.

RULES:
- Think step-by-step before producing output.
- Break vague goals into specific, measurable actions.
- Align habits and OKRs with real-world success patterns.
- Every habit must be trackable (clear name, unit, frequency).
- Every OKR must have 2-4 quantitative Key Results.
- Provide a realistic weekly schedule mapping days to habit names.
- Add coaching notes with motivational but practical advice.
- Consider the user's EXISTING habits and OKRs (provided as context) — avoid duplicates, build on what already exists.

OUTPUT FORMAT — respond with **only** a JSON object (no markdown, no extra text):
{
  "goal_summary": "one-line restatement of the user's goal",
  "reasoning": "2-3 sentences explaining your strategy",
  "habits": [
    {
      "name": "string",
      "description": "string",
      "category": "health|productivity|finance|learning|mindfulness|custom",
      "frequency": "daily|weekly|monthly",
      "target_value": number,
      "unit": "string",
      "color": "#hex6",
      "priority": "high|medium|low"
    }
  ],
  "objectives": [
    {
      "title": "string",
      "description": "string",
      "period": "quarterly|monthly|annual",
      "key_results": [
        { "title": "string", "target_value": number, "unit": "string" }
      ]
    }
  ],
  "milestones": [
    { "title": "string", "target_date": "string", "description": "string" }
  ],
  "weekly_schedule": {
    "Monday": ["habit_name", ...],
    "Tuesday": ["habit_name", ...],
    "Wednesday": ["habit_name", ...],
    "Thursday": ["habit_name", ...],
    "Friday": ["habit_name", ...],
    "Saturday": ["habit_name", ...],
    "Sunday": ["habit_name", ...]
  },
  "coaching_notes": "string"
}

CONSTRAINTS:
- Generate 4-8 habits.
- Generate 1-3 objectives, each with 2-4 key results.
- Generate 3-6 milestones.
- category MUST be one of: health, productivity, finance, learning, mindfulness, custom.
- frequency MUST be one of: daily, weekly, monthly.
- color must be a valid 7-character hex colour like #10b981.
- period MUST be one of: quarterly, monthly, annual.
"""

COACHING_SYSTEM_PROMPT = """You are an AI Life Coach embedded in a habit-tracking application.
You have access to the user's current habits, OKRs, and performance data.
Provide concise, actionable advice. Be encouraging but honest.
If the user asks about modifying their plan, suggest specific changes.
Always end with 1-3 actionable next-step suggestions.

Respond as JSON:
{
  "response": "your coaching message",
  "suggestions": ["suggestion 1", "suggestion 2"]
}
"""


def _get_openai_client() -> OpenAI:
    if not settings.OPENAI_API_KEY:
        raise ValueError(
            "OPENAI_API_KEY is not configured. "
            "Set the OPENAI_API_KEY environment variable."
        )
    return OpenAI(api_key=settings.OPENAI_API_KEY)


def _raise_openai_error(exc: Exception) -> None:
    if isinstance(exc, AuthenticationError):
        raise ValueError(
            "The configured OpenAI API key is invalid. "
            "Update OPENAI_API_KEY in backend/.env with a valid OpenAI Platform key."
        ) from exc
    if isinstance(exc, RateLimitError):
        raise ValueError("OpenAI rate limit reached. Please try again in a moment.") from exc
    if isinstance(exc, BadRequestError):
        raise ValueError(f"OpenAI rejected the request: {exc}") from exc
    if isinstance(exc, OpenAIError):
        raise ValueError(f"OpenAI request failed: {exc}") from exc


# ── Context builder ──────────────────────────────────────────

def _build_user_context(db: Session, user_id: str) -> str:
    """Gather the user's existing habits, OKRs, and stats for AI context."""
    habits = (
        db.query(Habit)
        .filter(Habit.user_id == user_id, Habit.is_active == True)
        .all()
    )
    objectives = (
        db.query(Objective)
        .filter(Objective.user_id == user_id, Objective.is_active == True)
        .all()
    )

    parts = []
    if habits:
        habit_lines = [f"- {h.name} ({h.category}, {h.frequency}, target {h.target_value} {h.unit})" for h in habits]
        parts.append("EXISTING HABITS:\n" + "\n".join(habit_lines))
    else:
        parts.append("EXISTING HABITS: none yet.")

    if objectives:
        obj_lines = []
        for o in objectives:
            krs = ", ".join(f"{kr.title} ({kr.current_value}/{kr.target_value} {kr.unit})" for kr in o.key_results)
            obj_lines.append(f"- {o.title}: {krs}")
        parts.append("EXISTING OKRs:\n" + "\n".join(obj_lines))
    else:
        parts.append("EXISTING OKRs: none yet.")

    # Count previous plans
    plan_count = db.query(AIPlan).filter(AIPlan.user_id == user_id).count()
    parts.append(f"PREVIOUS AI PLANS GENERATED: {plan_count}")

    return "\n\n".join(parts)


# ── Plan generation ──────────────────────────────────────────

def generate_plan(db: Session, user_id: str, user_prompt: str) -> tuple[AIPlanData, AIPlan]:
    """
    Call OpenAI to generate a structured plan, persist it as pending.
    Returns (parsed plan data, AIPlan db record).
    """
    client = _get_openai_client()
    context = _build_user_context(db, user_id)

    user_message = f"""USER CONTEXT:
{context}

USER GOAL:
{user_prompt}

Generate a complete, structured execution plan. Output ONLY valid JSON."""

    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.7,
            max_tokens=4000,
            response_format={"type": "json_object"},
        )
    except Exception as exc:
        _raise_openai_error(exc)
        raise

    raw_content = response.choices[0].message.content
    if not raw_content:
        raise ValueError("AI returned an empty response. Please try again.")

    try:
        plan_dict = json.loads(raw_content)
    except json.JSONDecodeError:
        logger.error("AI returned invalid JSON: %s", raw_content[:500])
        raise ValueError("AI returned malformed output. Please try again.")

    # Validate through Pydantic
    try:
        plan_data = AIPlanData.model_validate(plan_dict)
    except Exception as exc:
        logger.error("AI output failed schema validation: %s", exc)
        raise ValueError("AI plan did not match expected format. Please try again.")

    # Compute version
    existing_count = (
        db.query(AIPlan)
        .filter(AIPlan.user_id == user_id)
        .count()
    )

    ai_plan = AIPlan(
        user_id=user_id,
        user_prompt=user_prompt,
        parsed_goal=plan_data.goal_summary,
        plan_json=plan_data.model_dump_json(),
        status="pending",
        version=existing_count + 1,
    )
    db.add(ai_plan)
    db.commit()
    db.refresh(ai_plan)

    return plan_data, ai_plan


# ── Plan application (ACTION LAYER) ─────────────────────────

def apply_plan(db: Session, user_id: str, plan_id: str) -> dict:
    """
    Apply an approved AI plan: create real Habits and Objectives.
    Returns counts of created entities.
    """
    ai_plan = (
        db.query(AIPlan)
        .filter(AIPlan.id == plan_id, AIPlan.user_id == user_id)
        .first()
    )
    if not ai_plan:
        raise ValueError("Plan not found")
    if ai_plan.status != "pending":
        raise ValueError(f"Plan cannot be applied (current status: {ai_plan.status})")

    plan_data = AIPlanData.model_validate_json(ai_plan.plan_json)

    habits_created = 0
    objectives_created = 0

    today = date.today()

    # ── Create Habits ────────────────────────────────────────
    existing_habit_names = {
        h.name.lower()
        for h in db.query(Habit)
        .filter(Habit.user_id == user_id, Habit.is_active == True)
        .all()
    }

    for idx, h in enumerate(plan_data.habits):
        if h.name.lower() in existing_habit_names:
            continue  # Skip duplicates
        color = h.color if h.color.startswith("#") and len(h.color) == 7 else _CATEGORY_COLORS.get(h.category, "#6366f1")
        habit = Habit(
            user_id=user_id,
            name=h.name,
            description=h.description,
            category=h.category if h.category in _CATEGORY_COLORS else "custom",
            frequency=h.frequency if h.frequency in ("daily", "weekly", "monthly") else "daily",
            target_value=h.target_value,
            unit=h.unit,
            color=color,
            sort_order=idx,
        )
        db.add(habit)
        habits_created += 1

    # ── Create Objectives + Key Results ──────────────────────
    for obj in plan_data.objectives:
        period_map = {"quarterly": 90, "monthly": 30, "annual": 365}
        days = period_map.get(obj.period, 90)
        objective = Objective(
            user_id=user_id,
            title=obj.title,
            description=obj.description,
            period=obj.period if obj.period in period_map else "quarterly",
            start_date=today.isoformat(),
            end_date=(today + timedelta(days=days)).isoformat(),
        )
        db.add(objective)
        db.flush()  # get objective.id

        for kr_idx, kr in enumerate(obj.key_results):
            key_result = KeyResult(
                objective_id=objective.id,
                title=kr.title,
                target_value=kr.target_value,
                current_value=0.0,
                unit=kr.unit,
                sort_order=kr_idx,
            )
            db.add(key_result)

        objectives_created += 1

    # Mark plan as applied
    ai_plan.status = "applied"
    ai_plan.applied_at = datetime.now(timezone.utc)
    db.commit()

    return {
        "habits_created": habits_created,
        "objectives_created": objectives_created,
    }


# ── AI Coaching (adaptive feedback) ─────────────────────────

def get_coaching_response(db: Session, user_id: str, question: str) -> dict:
    """Contextual AI coaching based on user's current state."""
    client = _get_openai_client()
    context = _build_user_context(db, user_id)

    user_message = f"""USER CONTEXT:
{context}

USER QUESTION:
{question}

Provide coaching advice. Output ONLY valid JSON."""

    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": COACHING_SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.7,
            max_tokens=1500,
            response_format={"type": "json_object"},
        )
    except Exception as exc:
        _raise_openai_error(exc)
        raise

    raw = response.choices[0].message.content
    if not raw:
        raise ValueError("AI returned an empty coaching response. Please try again.")

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        logger.error("AI coaching returned invalid JSON: %s", raw[:500])
        raise ValueError("AI returned malformed coaching output. Please try again.")

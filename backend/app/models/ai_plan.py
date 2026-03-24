import uuid
from datetime import datetime

from sqlalchemy import String, DateTime, Text, ForeignKey, Integer, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base


class AIPlan(Base):
    """Stores AI-generated plans before user approval."""
    __tablename__ = "ai_plans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    user_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    parsed_goal: Mapped[str] = mapped_column(Text, nullable=False)          # AI-extracted goal summary
    plan_json: Mapped[str] = mapped_column(Text, nullable=False)            # Full structured JSON output
    status: Mapped[str] = mapped_column(String(20), default="pending")      # pending | applied | rejected
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    applied_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    owner = relationship("User", back_populates="ai_plans")

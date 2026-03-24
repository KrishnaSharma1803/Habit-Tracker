import logging

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import engine, Base
from .routers import auth, habits, dashboard, okrs, ai
from . import models  # noqa: F401 — ensure all tables are created

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

# Create all tables (for development; use Alembic migrations in production)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=settings.DESCRIPTION,
)

# CORS
_origins = [o for o in [
    settings.FRONTEND_URL,
    *settings.FRONTEND_URLS,
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
] if o]
# Deduplicate while preserving order
_seen: set[str] = set()
_allowed_origins: list[str] = []
for _o in _origins:
    _stripped = _o.rstrip("/")
    if _stripped and _stripped not in _seen:
        _seen.add(_stripped)
        _allowed_origins.append(_stripped)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_origin_regex=settings.CORS_LOCAL_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api")
app.include_router(habits.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(okrs.router, prefix="/api")
app.include_router(ai.router, prefix="/api")


@app.get("/api/health")
def health_check():
    return {"status": "healthy", "version": settings.VERSION}


@app.options("/{full_path:path}")
def preflight_handler(full_path: str):
    return Response(status_code=204)

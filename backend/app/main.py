"""FastAPI application entrypoint for PathPilot AI."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import text

import app.models  # noqa: F401
from app.api import (
    achievements,
    agents,
    auth,
    chat,
    dashboard,
    documents,
    github,
    interviews,
    jobs,
    knowledge_graph,
    planner,
    profile,
    quizzes,
    readiness,
    recommendations,
    reports,
    resumes,
    roadmap,
    showcase,
    skills,
)
from app.core.config import get_settings
from app.core.logging import configure_logging
from app.core.rate_limit import limiter
from app.db.base import Base
from app.db.seed import seed_database
from app.db.session import SessionLocal, engine

logger = logging.getLogger("pathpilot.main")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    app_logger = configure_logging(settings.DEBUG)
    settings.ensure_directories()

    if settings.APP_ENV.lower() == "production" and "dev-pathpilot-secret" in settings.JWT_SECRET_KEY:
        app_logger.warning("SECURITY WARNING: Default JWT_SECRET_KEY detected in production mode.")

    if settings.should_auto_create_tables:
        Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        counts = seed_database(db)
        app_logger.info("Database seeded: %s", counts)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        description="Intelligent AI-Powered Personalized Learning & Career Readiness Platform",
        version="1.1.0",
        lifespan=lifespan,
    )

    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_request: Request, exc: RequestValidationError):
        errors = [
            {"field": ".".join(str(loc) for loc in err["loc"]), "message": err["msg"]}
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={"detail": "Validation failed", "errors": errors},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception):
        logger.exception("Unhandled exception: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An unexpected internal error occurred. Please try again later."},
        )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-GitHub-Token"],
    )

    @app.get(f"{settings.API_PREFIX}/health", tags=["System"])
    def health_check():
        db_ok = False
        db = SessionLocal()
        try:
            db.execute(text("SELECT 1"))
            db_ok = True
        except Exception as exc:
            logger.error("Health check DB failure: %s", exc)
        finally:
            db.close()

        return {
            "status": "ok" if db_ok else "degraded",
            "database": "connected" if db_ok else "unreachable",
            "app": settings.APP_NAME,
            "environment": settings.APP_ENV,
            "llm_mode": "gemini_live" if settings.has_gemini_key else "local_fallback",
        }

    app.include_router(auth.router, prefix=settings.API_PREFIX)
    app.include_router(profile.router, prefix=settings.API_PREFIX)
    app.include_router(documents.router, prefix=settings.API_PREFIX)
    app.include_router(chat.router, prefix=settings.API_PREFIX)
    app.include_router(quizzes.router, prefix=settings.API_PREFIX)
    app.include_router(skills.router, prefix=settings.API_PREFIX)
    app.include_router(recommendations.router, prefix=settings.API_PREFIX)
    app.include_router(roadmap.router, prefix=settings.API_PREFIX)
    app.include_router(agents.router, prefix=settings.API_PREFIX)
    app.include_router(dashboard.router, prefix=settings.API_PREFIX)
    app.include_router(reports.router, prefix=settings.API_PREFIX)
    app.include_router(readiness.router, prefix=settings.API_PREFIX)
    app.include_router(resumes.router, prefix=settings.API_PREFIX)
    app.include_router(interviews.router, prefix=settings.API_PREFIX)
    app.include_router(github.router, prefix=settings.API_PREFIX)
    app.include_router(planner.router, prefix=settings.API_PREFIX)
    app.include_router(jobs.router, prefix=settings.API_PREFIX)
    app.include_router(knowledge_graph.router, prefix=settings.API_PREFIX)
    app.include_router(achievements.router, prefix=settings.API_PREFIX)
    app.include_router(showcase.router, prefix=settings.API_PREFIX)

    return app


app = create_app()

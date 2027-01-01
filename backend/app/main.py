from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.ezra import router as ezra_router
from app.api.oauth import router as oauth_router
from app.api.auth import github_token, router as auth_router
from app.api.health import router as health_router
from app.api.repos import router as repos_router
from app.api.security import router as security_router
from app.core.config import settings


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(
        title=settings.app_name,
        version="0.2.0",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router, prefix=settings.api_v1_prefix)
    application.include_router(repos_router, prefix=settings.api_v1_prefix)
    application.include_router(security_router, prefix=settings.api_v1_prefix)
    application.include_router(ezra_router, prefix=settings.api_v1_prefix)
    if settings.guest_only:
        application.dependency_overrides[github_token] = lambda: None
    else:
        application.include_router(auth_router, prefix=settings.api_v1_prefix)
        application.include_router(oauth_router, prefix=settings.api_v1_prefix)

    @application.get("/", tags=["root"])
    def root() -> dict[str, str]:
        return {
            "service": settings.app_name,
            "health": f"{settings.api_v1_prefix}/health",
            "analyze": f"{settings.api_v1_prefix}/repos/analyze",
        }

    return application


app = create_app()

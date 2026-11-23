"""AIVORA's local FastAPI service."""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.config.settings import settings
from app.database.connection import init_db
from app.routers import api_consumer, apis, models, predict, training


@asynccontextmanager
async def lifespan(app):
    init_db()
    yield


origins = [
    origin.strip() for origin in settings.CORS_ORIGINS.split(",")
    if origin.strip().startswith(("http://", "https://")) and "*" not in origin
]

app = FastAPI(title="AIVORA API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
@app.middleware("http")
async def reject_untrusted_browser_writes(request: Request, call_next):
    origin = request.headers.get("origin")
    if request.method == "POST" and origin is not None and origin not in origins:
        return JSONResponse({"detail": "Origin not allowed"}, status_code=403)
    return await call_next(request)


app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])
app.include_router(models.router, prefix="/api/models", tags=["models"])
app.include_router(training.router, prefix="/api/training", tags=["training"])
app.include_router(predict.router, prefix="/api/predict", tags=["predict"])
app.include_router(apis.router, prefix="/api/apis", tags=["apis"])
app.include_router(api_consumer.router, prefix="/api/consume", tags=["consume"])


@app.get("/healthz")
def health_check():
    return {"status": "ok"}

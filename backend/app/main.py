from collections import defaultdict
from contextlib import asynccontextmanager
import time
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.app.config import get_settings
from backend.app.database import Base, SessionLocal, engine
from backend.app.models import Listing
from backend.app.routers import admin, auth, bookings, catalog, customer, flagship, merchant

settings = get_settings()

# Simple sliding-window in-memory rate limiter (Redis-ready for multi-worker deployments)
_rate_buckets: dict[str, list[float]] = defaultdict(list)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Find Everything API",
    description="AI-powered hyperlocal discovery, comparison, recommendation & booking platform for Jaipur, Rajasthan.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_and_rate_limit(request: Request, call_next):
    client_ip = request.client.host if request.client else "local"
    now = time.time()
    bucket = [t for t in _rate_buckets[client_ip] if now - t < 60]
    if len(bucket) > settings.RATE_LIMIT_PER_MINUTE and not request.url.path.startswith("/api/v1/health"):
        return JSONResponse(status_code=429, content={"detail": "Too many requests. Please slow down."})
    bucket.append(now)
    _rate_buckets[client_ip] = bucket

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# WebSocket notifications manager
class ConnectionManager:
    def __init__(self):
        self.active: list[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.append(ws)

    def disconnect(self, ws: WebSocket):
        if ws in self.active:
            self.active.remove(ws)

    async def broadcast(self, message: dict):
        for ws in list(self.active):
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect(ws)


ws_manager = ConnectionManager()


@app.websocket("/ws/notifications")
async def websocket_notifications(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        await websocket.send_json({"type": "connected", "message": "Connected to Find Everything live updates."})
        while True:
            _ = await websocket.receive_text()
            await websocket.send_json({"type": "pong", "ts": time.time()})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)


# Mount API v1 routers
API_PREFIX = "/api/v1"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(catalog.router, prefix=API_PREFIX)
app.include_router(bookings.router, prefix=API_PREFIX)
app.include_router(customer.router, prefix=API_PREFIX)
app.include_router(merchant.router, prefix=API_PREFIX)
app.include_router(admin.router, prefix=API_PREFIX)
app.include_router(flagship.router, prefix=API_PREFIX)


@app.get(f"{API_PREFIX}/health")
def health_check():
    db = SessionLocal()
    try:
        count = db.query(Listing).count()
    finally:
        db.close()
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "env": settings.APP_ENV,
        "database_dialect": engine.dialect.name,
        "listings_seeded": count,
        "razorpay_configured": settings.is_razorpay_configured,
        "ai_provider": settings.AI_PROVIDER,
    }


@app.get(f"{API_PREFIX}/sitemap-urls")
def sitemap_urls():
    db = SessionLocal()
    try:
        slugs = [r[0] for r in db.query(Listing.slug).filter(Listing.approval_status == "approved").all()]
    finally:
        db.close()
    return {"listings": [f"/listings/{s}" for s in slugs]}


@app.get("/")
def root():
    return {
        "name": "Find Everything API",
        "tagline": "Everything You Need. One Search.",
        "city": "Jaipur, Rajasthan, India",
        "docs": "/docs",
        "health": "/api/v1/health",
    }

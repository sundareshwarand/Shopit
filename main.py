"""
SHOPIT — FastAPI Application Entry Point.
Sets up CORS, includes all routers, and seeds the database on startup.
"""
import sys
import os

# Add project root and ml directory to path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, PROJECT_ROOT)
sys.path.insert(0, os.path.join(PROJECT_ROOT, "backend"))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine, Base
from .routers import auth_router, products_router, orders_router, returns_router, customers_router, scoring_router, voice_router

app = FastAPI(
    title="SHOPIT API",
    description="AI-Powered Return Fraud Detection E-Commerce Platform",
    version="1.0.0",
)

# CORS — allow frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router.router)
app.include_router(products_router.router)
app.include_router(orders_router.router)
app.include_router(returns_router.router)
app.include_router(customers_router.router)
app.include_router(scoring_router.router)
app.include_router(voice_router.router)


@app.on_event("startup")
def startup_event():
    """Create database tables and seed data on startup."""
    Base.metadata.create_all(bind=engine)

    # Run seed script
    try:
        from database.seed import seed_database
        seed_database()
        print("[OK] Database initialized and seeded")
    except Exception as e:
        print(f"[WARNING] Database seeding note: {e}")


@app.get("/")
def root():
    """Health check endpoint."""
    return {
        "app": "SHOPIT",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/api/health")
def health_check():
    """API health check."""
    return {"status": "healthy"}

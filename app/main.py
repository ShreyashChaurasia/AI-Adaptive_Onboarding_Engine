"""
AI-Adaptive Onboarding Engine — FastAPI Entry Point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router as api_router

app = FastAPI(
    title="AI-Adaptive Onboarding Engine",
    description="Parses resumes & job descriptions, identifies skill gaps, and generates personalised learning pathways.",
    version="0.1.0",
)

# CORS — allow frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routes
app.include_router(api_router, prefix="/api")


@app.get("/health")
def health():
    """Health check endpoint for Docker / monitoring."""
    return {"status": "ok", "version": "0.1.0"}

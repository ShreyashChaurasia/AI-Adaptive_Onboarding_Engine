"""
API Routes — placeholder router for the onboarding engine.
"""

from fastapi import APIRouter

router = APIRouter()


@router.get("/ping")
def ping():
    """Simple ping endpoint to verify API routing."""
    return {"message": "pong"}

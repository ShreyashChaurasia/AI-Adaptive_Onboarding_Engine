"""
Pydantic schemas for skill gap analysis results.
"""

from typing import List
from pydantic import BaseModel, Field


class SkillGap(BaseModel):
    """A single identified skill gap."""
    skill: str = Field(..., description="The missing or weak skill name")
    closest_candidate_skill: str = Field(
        "",
        description="Closest matching candidate skill, if any",
    )
    max_similarity: float = Field(
        0.0, description="Highest cosine similarity to any candidate skill (0–1)"
    )
    gap_score: float = Field(
        1.0, description="Gap severity: 1 - max_similarity (higher = bigger gap)"
    )
    is_required: bool = Field(
        True, description="True if this is a required skill, False if preferred"
    )
    priority_score: float = Field(
        0.0, description="Weighted priority score for ordering"
    )


class SkillMatch(BaseModel):
    """A skill the candidate already possesses that matches a role requirement."""
    role_skill: str = Field(..., description="Skill from the role requirements")
    candidate_skill: str = Field(..., description="Matching candidate skill")
    similarity: float = Field(..., description="Cosine similarity score")
    is_required: bool = Field(
        True, description="True if this matched skill came from required skills"
    )


class GapAnalysisResult(BaseModel):
    """Complete output of the skill gap analysis pipeline."""
    candidate_name: str = Field("Unknown")
    role_title: str = Field("")
    domain: str = Field("technical")
    matched_skills: List[SkillMatch] = Field(default_factory=list)
    gaps: List[SkillGap] = Field(
        default_factory=list,
        description="Missing skills, sorted by priority_score descending",
    )
    coverage_pct: float = Field(
        0.0, description="Percentage of required skills already covered"
    )
    total_required: int = Field(0)
    total_gaps: int = Field(0)

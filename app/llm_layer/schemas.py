"""
Pydantic schemas for the LLM reasoning and grounding layer.
"""

from typing import List, Optional
from pydantic import BaseModel, Field

from app.gap_engine.schemas import SkillGap, SkillMatch
from app.path_planner.schemas import PathStep


class ReasoningTrace(BaseModel):
    """Structured reasoning trace for a single module in the pathway."""
    module_id: str = Field(..., description="Catalog module ID, e.g. 'MOD-042'")
    module_title: str = Field(..., description="Human-readable module title")
    gap_identified: str = Field(..., description="The skill gap this module addresses")
    gap_score: float = Field(0.0, description="Gap severity score (0–1)")
    is_direct_gap: bool = Field(
        True,
        description="True if this is a direct gap; False if it's a prerequisite",
    )
    why_included: str = Field(
        "",
        description="Natural-language explanation of why this module is in the pathway",
    )
    prerequisites_satisfied: List[str] = Field(
        default_factory=list,
        description="Prerequisite skills the candidate already has",
    )
    prerequisites_missing: List[str] = Field(
        default_factory=list,
        description="Prerequisite skills covered earlier in the path",
    )
    estimated_hours: int = Field(0, description="Estimated duration in hours")
    catalog_source: str = Field(..., description="Catalog module ID confirming grounding")


class GroundedPathway(BaseModel):
    """Full pathway output with reasoning traces and validation metadata."""
    candidate_name: str = Field("Unknown")
    role_title: str = Field("")
    domain: str = Field("technical")
    matched_skills: List[SkillMatch] = Field(default_factory=list)
    gaps: List[SkillGap] = Field(default_factory=list)
    coverage_pct: float = Field(0.0)
    total_required: int = Field(0)
    total_gaps: int = Field(0)
    steps: List[PathStep] = Field(default_factory=list)
    reasoning_traces: List[ReasoningTrace] = Field(default_factory=list)
    total_modules: int = Field(0)
    total_hours: int = Field(0)
    skills_added_as_prereqs: List[str] = Field(default_factory=list)
    direct_gap_skills: List[str] = Field(default_factory=list)
    grounding_validated: bool = Field(
        False, description="True if all module IDs passed hallucination guard"
    )
    validation_errors: List[str] = Field(
        default_factory=list,
        description="Any hallucination validation errors encountered",
    )

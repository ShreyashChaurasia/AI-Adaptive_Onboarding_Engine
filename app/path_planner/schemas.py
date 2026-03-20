"""
Pydantic schemas for the adaptive path planner output.
"""

from typing import List, Optional
from pydantic import BaseModel, Field


class CatalogModule(BaseModel):
    """A single course module from the training catalog."""
    id: str = Field(..., description="Unique module ID, e.g. 'MOD-001'")
    skill: str = Field(..., description="Primary skill this module teaches")
    title: str = Field(..., description="Human-readable module title")
    duration_hours: int = Field(..., description="Estimated duration in hours")
    level: str = Field(
        "beginner",
        description="Difficulty level: beginner | intermediate | advanced",
    )
    domain: str = Field("technical", description="Domain: technical | operational | desk_admin")
    prerequisites: List[str] = Field(default_factory=list, description="Prerequisite skill names")


class PathStep(BaseModel):
    """A single step in the ordered learning pathway."""
    order: int = Field(..., description="1-indexed position in the learning path")
    skill: str = Field(..., description="Skill to learn at this step")
    is_gap: bool = Field(
        True,
        description="True if this skill is a direct gap; False if it's a prerequisite",
    )
    module: Optional[CatalogModule] = Field(
        None, description="Matched catalog module (None if no match found)"
    )
    reason: str = Field(
        "",
        description="Brief explanation of why this step is included",
    )


class LearningPathResult(BaseModel):
    """Complete output of the adaptive path planner."""
    candidate_name: str = Field("Unknown")
    role_title: str = Field("")
    domain: str = Field("technical")
    steps: List[PathStep] = Field(
        default_factory=list,
        description="Ordered learning steps respecting prerequisites",
    )
    total_modules: int = Field(0, description="Number of modules in the path")
    total_hours: int = Field(0, description="Total estimated training hours")
    skills_added_as_prereqs: List[str] = Field(
        default_factory=list,
        description="Skills added to the path because they are missing prerequisites",
    )
    direct_gap_skills: List[str] = Field(
        default_factory=list,
        description="Skills from the original gap list",
    )

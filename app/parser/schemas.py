"""
Pydantic schemas for parsed resume and job description data.
"""

from typing import List, Optional
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Resume / Candidate Profile
# ---------------------------------------------------------------------------

class Skill(BaseModel):
    """A single skill entry extracted from a resume."""
    name: str = Field(..., description="Skill name, e.g. 'Python'")
    years: Optional[int] = Field(None, description="Years of experience")
    level: str = Field(
        "beginner",
        description="Proficiency level: beginner | intermediate | advanced",
    )


class Education(BaseModel):
    degree: str = Field(..., description="Degree title, e.g. 'B.Tech'")
    field: str = Field(..., description="Field of study, e.g. 'Computer Science'")
    year: Optional[int] = Field(None, description="Graduation year")


class CandidateProfile(BaseModel):
    """Structured output from the resume parser."""
    name: str = Field("Unknown", description="Candidate's full name")
    skills: List[Skill] = Field(default_factory=list)
    education: List[Education] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    previous_titles: List[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Job Description / Role Profile
# ---------------------------------------------------------------------------

class RoleProfile(BaseModel):
    """Structured output from the JD parser."""
    role_title: str = Field(..., description="Job title, e.g. 'ML Engineer'")
    domain: str = Field(
        "technical",
        description="Domain classification: technical | operational | desk_admin",
    )
    required_skills: List[str] = Field(default_factory=list)
    preferred_skills: List[str] = Field(default_factory=list)
    seniority: str = Field(
        "mid",
        description="Seniority level: junior | mid | senior",
    )
    certifications_required: List[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Normalised Skill Mapping
# ---------------------------------------------------------------------------

class NormalisedSkill(BaseModel):
    """A skill after canonical normalisation."""
    raw: str = Field(..., description="Original skill name from document")
    canonical: str = Field(..., description="Mapped O*NET canonical skill name")
    confidence: float = Field(
        0.0, description="Cosine similarity confidence (0–1)"
    )

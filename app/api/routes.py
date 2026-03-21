"""
API Routes — document parsing, gap analysis, and learning path endpoints.
"""

from collections import Counter

from fastapi import APIRouter, UploadFile, File, HTTPException

from app.parser.resume_parser import parse_resume_file
from app.parser.jd_parser import parse_jd_file
from app.normaliser.skill_normaliser import normalise_many
from app.gap_engine.gap_detector import run_gap_analysis
from app.path_planner.path_planner import run_path_planner, load_catalog
from app.llm_layer.reasoning_trace import generate_all_traces

router = APIRouter()


@router.get("/ping")
def ping():
    """Simple ping endpoint to verify API routing."""
    return {"message": "pong"}


@router.get("/catalog-summary")
def catalog_summary():
    """Expose a compact summary of the current training catalog for the UI."""
    catalog = load_catalog()

    domain_counts = Counter(module.domain for module in catalog)
    level_counts = Counter(module.level for module in catalog)
    total_hours = sum(module.duration_hours for module in catalog)

    return {
        "total_modules": len(catalog),
        "total_hours": total_hours,
        "domains": [
            {"domain": domain, "modules": count}
            for domain, count in sorted(domain_counts.items())
        ],
        "levels": [
            {"level": level, "modules": count}
            for level, count in sorted(level_counts.items())
        ],
    }


@router.post("/parse")
async def parse_documents(
    resume: UploadFile = File(..., description="Resume file (PDF, DOCX, or TXT)"),
    jd: UploadFile = File(..., description="Job description file (PDF, DOCX, or TXT)"),
):
    """
    Parse a resume and job description, extract skills, and normalise them.

    Returns structured candidate and role profiles with normalised skill names.
    """
    try:
        # Read uploaded files
        resume_bytes = await resume.read()
        jd_bytes = await jd.read()

        # Parse documents via LLM
        candidate_profile = parse_resume_file(resume.filename, resume_bytes)
        role_profile = parse_jd_file(jd.filename, jd_bytes)

        # Normalise skills
        candidate_skill_names = [s.name for s in candidate_profile.skills]
        normalised_candidate = normalise_many(candidate_skill_names)

        all_role_skills = role_profile.required_skills + role_profile.preferred_skills
        normalised_role = normalise_many(all_role_skills)

        return {
            "candidate_profile": candidate_profile.model_dump(),
            "role_profile": role_profile.model_dump(),
            "normalised_candidate_skills": normalised_candidate,
            "normalised_role_skills": normalised_role,
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@router.post("/gap-analysis")
async def gap_analysis(
    resume: UploadFile = File(..., description="Resume file (PDF, DOCX, or TXT)"),
    jd: UploadFile = File(..., description="Job description file (PDF, DOCX, or TXT)"),
):
    """
    Full pipeline: parse documents → detect skill gaps → rank by priority.

    Returns matched skills, ranked gaps, and coverage percentage.
    """
    try:
        resume_bytes = await resume.read()
        jd_bytes = await jd.read()

        # Parse documents via LLM
        candidate_profile = parse_resume_file(resume.filename, resume_bytes)
        role_profile = parse_jd_file(jd.filename, jd_bytes)

        # Run gap analysis
        result = run_gap_analysis(candidate_profile, role_profile)

        return result.model_dump()

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@router.post("/learning-path")
async def learning_path(
    resume: UploadFile = File(..., description="Resume file (PDF, DOCX, or TXT)"),
    jd: UploadFile = File(..., description="Job description file (PDF, DOCX, or TXT)"),
):
    """
    Full pipeline: parse → gap analysis → adaptive path planning → reasoning traces.

    Returns a grounded learning pathway with ordered modules, reasoning traces
    for every step, and hallucination guard validation status.
    """
    try:
        resume_bytes = await resume.read()
        jd_bytes = await jd.read()

        # Parse documents via LLM
        candidate_profile = parse_resume_file(resume.filename, resume_bytes)
        role_profile = parse_jd_file(jd.filename, jd_bytes)

        # Run gap analysis
        gap_result = run_gap_analysis(candidate_profile, role_profile)

        # Run path planner
        path_result = run_path_planner(gap_result, candidate_profile)

        # Generate reasoning traces + grounding validation
        candidate_skill_names = [s.name for s in candidate_profile.skills]
        grounded = generate_all_traces(
            path_result=path_result,
            gap_result=gap_result,
            candidate_skills=candidate_skill_names,
            use_llm=True,
        )

        return grounded.model_dump()

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")

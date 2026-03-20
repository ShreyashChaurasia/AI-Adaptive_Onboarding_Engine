"""
API Routes — document parsing, gap analysis, and full pipeline endpoints.
"""

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional

from app.parser.resume_parser import parse_resume_file, parse_resume
from app.parser.jd_parser import parse_jd_file, parse_jd
from app.normaliser.skill_normaliser import normalise_many
from app.gap_engine.gap_detector import run_gap_analysis
from app.path_planner.skill_graph import get_prereq_depth, build_skill_graph
from app.path_planner.path_planner import plan_learning_path, compute_path_stats
from app.database import save_analysis, get_analysis, list_analyses

router = APIRouter()


@router.get("/ping")
def ping():
    """Simple ping endpoint to verify API routing."""
    return {"message": "pong"}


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
        resume_bytes = await resume.read()
        jd_bytes = await jd.read()

        candidate_profile = parse_resume_file(resume.filename, resume_bytes)
        role_profile = parse_jd_file(jd.filename, jd_bytes)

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

        candidate_profile = parse_resume_file(resume.filename, resume_bytes)
        role_profile = parse_jd_file(jd.filename, jd_bytes)

        result = run_gap_analysis(candidate_profile, role_profile)
        return result.model_dump()

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@router.post("/analyze")
async def analyze_full_pipeline(
    resume: UploadFile = File(..., description="Resume file (PDF, DOCX, or TXT)"),
    jd: Optional[UploadFile] = File(None, description="Job description file (optional if jd_text provided)"),
    jd_text: Optional[str] = Form(None, description="Job description as plain text"),
):
    """
    Full analysis pipeline:
    1. Parse resume + JD
    2. Normalise skills
    3. Detect & rank skill gaps
    4. Generate learning path with prerequisite traversal
    5. Persist result to database

    Accepts JD as either a file upload OR plain text via form field.
    Returns complete analysis with gaps, learning path, and stats.
    """
    try:
        # --- 1. Read inputs ---
        resume_bytes = await resume.read()
        candidate_profile = parse_resume_file(resume.filename, resume_bytes)

        if jd and jd.filename:
            jd_bytes = await jd.read()
            role_profile = parse_jd_file(jd.filename, jd_bytes)
        elif jd_text:
            role_profile = parse_jd(jd_text)
        else:
            raise HTTPException(
                status_code=400,
                detail="Provide either a JD file upload or jd_text field.",
            )

        # --- 2. Gap analysis with prerequisite depths ---
        domain = role_profile.domain
        skill_graph = build_skill_graph(domain)
        prereq_depths = get_prereq_depth(skill_graph)

        gap_result = run_gap_analysis(
            candidate_profile,
            role_profile,
            prereq_depths=prereq_depths,
        )

        # --- 3. Learning path ---
        gap_skill_names = [g.skill for g in gap_result.gaps]
        candidate_skill_names = [s.name for s in candidate_profile.skills]

        # Also include normalised canonical names
        normalised = normalise_many(candidate_skill_names)
        canonical_candidate = list(set(
            [n["canonical"] for n in normalised] + candidate_skill_names
        ))

        learning_path = plan_learning_path(
            gap_skills=gap_skill_names,
            candidate_skills=canonical_candidate,
            domain=domain,
        )
        path_stats = compute_path_stats(learning_path)

        # --- 4. Build response ---
        response = {
            "candidate_profile": candidate_profile.model_dump(),
            "role_profile": role_profile.model_dump(),
            "gap_analysis": gap_result.model_dump(),
            "learning_path": learning_path,
            "path_stats": path_stats,
            "candidate_name": candidate_profile.name,
            "role_title": role_profile.role_title,
            "domain": domain,
        }

        # --- 5. Persist ---
        analysis_id = save_analysis(response)
        response["analysis_id"] = analysis_id

        return response

    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")


@router.get("/history")
def get_history():
    """List recent analyses (metadata only)."""
    return list_analyses(limit=20)


@router.get("/history/{analysis_id}")
def get_history_detail(analysis_id: str):
    """Retrieve a full analysis by ID."""
    result = get_analysis(analysis_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return result

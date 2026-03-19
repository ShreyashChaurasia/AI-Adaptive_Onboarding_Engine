"""
Job Description Parser — extracts structured role profile from JD text via LLM.
"""

from app.llm_layer.client import call_llm, parse_llm_json
from app.parser.extractor import extract_text
from app.parser.schemas import RoleProfile

SYSTEM_PROMPT = """You are a precise job description data extractor.
Given job description text, extract structured information and return ONLY valid JSON.
Never add commentary, markdown, or explanation — just the JSON object."""

EXTRACTION_PROMPT = """\
Extract the following from this job description and return as a JSON object:

{{
  "role_title": "<job title>",
  "domain": "technical|operational|desk_admin",
  "required_skills": ["<skill_name>"],
  "preferred_skills": ["<skill_name>"],
  "seniority": "junior|mid|senior",
  "certifications_required": ["<certification_name>"]
}}

Rules:
- "domain": classify as "technical" (engineering/IT/data), "operational" (manufacturing/logistics/field), or "desk_admin" (HR/finance/admin)
- "required_skills": skills explicitly listed as required, mandatory, or must-have
- "preferred_skills": skills listed as preferred, nice-to-have, or bonus
- "seniority": infer from title and years of experience mentioned. "junior" (0-2 yrs), "mid" (2-5 yrs), "senior" (5+ yrs)
- Include ALL technical skills, tools, frameworks, and methodologies mentioned
- Return ONLY valid JSON, no markdown fences

JOB DESCRIPTION TEXT:
{jd_text}
"""


def parse_jd(jd_text: str) -> RoleProfile:
    """
    Parse raw JD text into a structured RoleProfile.

    Args:
        jd_text: Plain text extracted from a job description.

    Returns:
        RoleProfile with extracted role requirements.
    """
    prompt = EXTRACTION_PROMPT.format(jd_text=jd_text)
    raw_output = call_llm(prompt, system_prompt=SYSTEM_PROMPT, json_mode=True)
    data = parse_llm_json(raw_output)
    return RoleProfile(**data)


def parse_jd_file(filename: str, file_bytes: bytes) -> RoleProfile:
    """
    Convenience wrapper: extract text from file, then parse.

    Args:
        filename: Original filename (for extension detection).
        file_bytes: Raw file content.

    Returns:
        RoleProfile parsed from the document.
    """
    text = extract_text(filename, file_bytes)
    return parse_jd(text)

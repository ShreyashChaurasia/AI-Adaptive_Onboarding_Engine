"""
Resume Parser — extracts structured candidate profile from resume text via LLM.
"""

from app.llm_layer.client import call_llm, parse_llm_json
from app.parser.extractor import extract_text
from app.parser.schemas import CandidateProfile

SYSTEM_PROMPT = """You are a precise resume data extractor. 
Given resume text, extract structured information and return ONLY valid JSON.
Never add commentary, markdown, or explanation — just the JSON object."""

EXTRACTION_PROMPT = """\
Extract the following from this resume and return as a JSON object:

{{
  "name": "<candidate full name>",
  "skills": [
    {{"name": "<skill name>", "years": <years_experience_int_or_null>, "level": "beginner|intermediate|advanced"}}
  ],
  "education": [
    {{"degree": "<degree>", "field": "<field of study>", "year": <graduation_year_int_or_null>}}
  ],
  "certifications": ["<certification_name>"],
  "previous_titles": ["<job_title>"]
}}

Rules:
- For "level": use "beginner" (0-1 years), "intermediate" (2-4 years), "advanced" (5+ years)
- If years of experience is not mentioned, estimate from context or set to null
- Include ALL technical skills, tools, frameworks, and methodologies mentioned
- Include soft skills only if explicitly stated
- Return ONLY valid JSON, no markdown fences

RESUME TEXT:
{resume_text}
"""


def parse_resume(resume_text: str) -> CandidateProfile:
    """
    Parse raw resume text into a structured CandidateProfile.

    Args:
        resume_text: Plain text extracted from a resume document.

    Returns:
        CandidateProfile with extracted skills, education, certs, and titles.
    """
    prompt = EXTRACTION_PROMPT.format(resume_text=resume_text)
    raw_output = call_llm(prompt, system_prompt=SYSTEM_PROMPT, json_mode=True)
    data = parse_llm_json(raw_output)
    return CandidateProfile(**data)


def parse_resume_file(filename: str, file_bytes: bytes) -> CandidateProfile:
    """
    Convenience wrapper: extract text from file, then parse.

    Args:
        filename: Original filename (for extension detection).
        file_bytes: Raw file content.

    Returns:
        CandidateProfile parsed from the document.
    """
    text = extract_text(filename, file_bytes)
    return parse_resume(text)

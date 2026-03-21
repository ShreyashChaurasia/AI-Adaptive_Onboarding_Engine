"""
AI-Adaptive Onboarding Engine — LLM Client Abstraction
Supports Ollama (default, local) and OpenAI providers.
"""

import os
import json
from typing import Optional, Dict, Any
from dotenv import load_dotenv

load_dotenv()

LLM_PROVIDER = os.getenv("LLM_PROVIDER", "ollama").lower()
LLM_MODEL = os.getenv("LLM_MODEL", "llama3")


def call_llm(
    prompt: str,
    system_prompt: Optional[str] = None,
    json_mode: bool = False,
) -> str:
    """
    Call the configured LLM provider and return the raw response string.

    Args:
        prompt: The user prompt to send.
        system_prompt: Optional system-level instruction.
        json_mode: If True, request JSON output format from the model.

    Returns:
        The model's response as a plain string.
    """
    if LLM_PROVIDER == "mock":
        return _call_mock(prompt, json_mode)
    elif LLM_PROVIDER == "ollama":
        return _call_ollama(prompt, system_prompt, json_mode)
    elif LLM_PROVIDER == "openai":
        return _call_openai(prompt, system_prompt, json_mode)
    else:
        raise ValueError(f"Unsupported LLM provider: {LLM_PROVIDER}")


# ---------------------------------------------------------------------------
# Mock (for testing/verification)
# ---------------------------------------------------------------------------

def _call_mock(prompt: str, json_mode: bool = False) -> str:
    """Returns static JSON responses for verification."""
    lower_prompt = prompt.lower()
    
    if "resume" in lower_prompt:
        return json.dumps({
            "name": "Priya Sharma",
            "skills": [
                {"name": "Python", "years": 3, "level": "intermediate"},
                {"name": "SQL", "years": 3, "level": "intermediate"},
                {"name": "Machine Learning", "years": 2, "level": "intermediate"}
            ],
            "education": [{"degree": "B.Tech", "field": "Computer Science", "year": 2020}],
            "certifications": ["AWS Cloud Practitioner"],
            "previous_titles": ["Data Scientist", "Junior Data Analyst"]
        })
    elif "job description" in lower_prompt:
        return json.dumps({
            "role_title": "ML Engineer",
            "domain": "technical",
            "required_skills": ["Python", "Machine Learning", "Docker", "Kubernetes"],
            "preferred_skills": ["SQL", "FastAPI", "NLP"],
            "seniority": "mid",
            "certifications_required": []
        })
    elif "reasoning" in lower_prompt or "trace" in lower_prompt:
        # Extract module info from prompt if possible (for realism)
        import re
        module_id_match = re.search(r"\[(MOD-\d{3})\]", prompt)
        module_title_match = re.search(r"\] (.*)\n", prompt)
        skill_match = re.search(r"STEP \d+: (.*)\n", prompt)
        
        module_id = module_id_match.group(1) if module_id_match else "MOD-001"
        module_title = module_title_match.group(1).strip() if module_title_match else "Core Skills Training"
        skill = skill_match.group(1).strip() if skill_match else "Python"
        
        return json.dumps({
            "module_id": module_id,
            "module_title": module_title,
            "gap_identified": skill,
            "gap_score": 0.8,
            "is_direct_gap": True,
            "why_included": f"This module directly addresses the requirement for {skill} mastery.",
            "prerequisites_satisfied": [],
            "prerequisites_missing": [],
            "estimated_hours": 10,
            "catalog_source": module_id
        })
    
    return "{}"


# ---------------------------------------------------------------------------
# Ollama (local, default)
# ---------------------------------------------------------------------------

def _call_ollama(
    prompt: str,
    system_prompt: Optional[str] = None,
    json_mode: bool = False,
) -> str:
    import ollama  # lazy import so the module loads even if ollama isn't installed

    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    kwargs: Dict[str, Any] = {
        "model": LLM_MODEL,
        "messages": messages,
        "options": {"temperature": 0.1},
    }
    if json_mode:
        kwargs["format"] = "json"

    response = ollama.chat(**kwargs)
    return response["message"]["content"]


# ---------------------------------------------------------------------------
# OpenAI
# ---------------------------------------------------------------------------

def _call_openai(
    prompt: str,
    system_prompt: Optional[str] = None,
    json_mode: bool = False,
) -> str:
    import openai  # lazy import

    client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    kwargs: Dict[str, Any] = {
        "model": LLM_MODEL,
        "messages": messages,
        "temperature": 0.1,
    }
    if json_mode:
        kwargs["response_format"] = {"type": "json_object"}

    response = client.chat.completions.create(**kwargs)
    return response.choices[0].message.content


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def parse_llm_json(llm_output: str) -> Dict[str, Any]:
    """
    Parse JSON from LLM output, stripping any markdown fences the model
    may have wrapped around the JSON.
    """
    text = llm_output.strip()
    # Strip ```json ... ``` wrapper
    if text.startswith("```json"):
        text = text[7:]
    elif text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return json.loads(text.strip())

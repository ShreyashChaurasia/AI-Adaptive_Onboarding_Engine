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
    if LLM_PROVIDER == "ollama":
        return _call_ollama(prompt, system_prompt, json_mode)
    elif LLM_PROVIDER == "openai":
        return _call_openai(prompt, system_prompt, json_mode)
    else:
        raise ValueError(f"Unsupported LLM provider: {LLM_PROVIDER}")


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

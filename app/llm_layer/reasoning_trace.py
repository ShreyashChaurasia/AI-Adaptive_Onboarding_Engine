"""
Reasoning Trace Generator — produces a structured JSON reasoning trace
for every module in the learning pathway.

Supports two modes:
1. LLM-powered: Uses the configured LLM with RAG context for rich explanations
2. Deterministic fallback: Builds traces from gap data + catalog mapping
   (used when LLM is unavailable, ensuring the pipeline never breaks)
"""

import json
import logging
from typing import List, Optional, Dict

from app.llm_layer.schemas import ReasoningTrace, GroundedPathway
from app.llm_layer.rag import build_catalog_context, build_catalog_index, retrieve_modules
from app.llm_layer.hallucination_guard import validate_recommendations, HallucinationError
from app.llm_layer.client import call_llm, parse_llm_json
from app.path_planner.schemas import LearningPathResult, PathStep, CatalogModule
from app.path_planner.path_planner import load_catalog
from app.gap_engine.schemas import GapAnalysisResult, SkillGap

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# LLM prompts
# ---------------------------------------------------------------------------

_SYSTEM_PROMPT = """You are a learning pathway advisor. You MUST only recommend modules that are
explicitly listed in the CATALOG provided below. If a skill gap cannot be
addressed by a catalog module, state this clearly. Never invent module names,
IDs, or durations.

CATALOG:
{catalog_context}"""

_TRACE_PROMPT = """Generate a reasoning trace for the following learning step.

STEP {order}: {skill}
Module assigned: [{module_id}] {module_title}
Duration: {duration}h | Level: {level}

Gap context:
- Is direct gap: {is_gap}
- Gap score: {gap_score}
- Candidate already knows: {known_skills}

Respond in strict JSON format:
{{
  "module_id": "{module_id}",
  "module_title": "{module_title}",
  "gap_identified": "{skill}",
  "gap_score": {gap_score},
  "is_direct_gap": {is_gap_json},
  "why_included": "<1-2 sentence explanation of why this module is needed>",
  "prerequisites_satisfied": [<list of prerequisite skills the candidate already has>],
  "prerequisites_missing": [<list of prerequisite skills covered earlier in this path>],
  "estimated_hours": {duration},
  "catalog_source": "{module_id}"
}}

Return ONLY valid JSON. No markdown, no preamble."""


# ---------------------------------------------------------------------------
# Deterministic fallback trace
# ---------------------------------------------------------------------------

def _build_deterministic_trace(
    step: PathStep,
    gap_map: Dict[str, SkillGap],
    candidate_skills: List[str],
    earlier_skills: List[str],
) -> Optional[ReasoningTrace]:
    """
    Build a reasoning trace without calling the LLM.

    Args:
        step: The path step to generate a trace for.
        gap_map: Dict mapping skill name → SkillGap.
        candidate_skills: Skills the candidate already has.
        earlier_skills: Skills covered earlier in the path.

    Returns:
        ReasoningTrace, or None if no module is assigned.
    """
    if step.module is None:
        return None

    gap = gap_map.get(step.skill)
    gap_score = gap.gap_score if gap else 0.0

    # Determine which module prerequisites are satisfied vs. covered earlier
    prereqs = step.module.prerequisites if step.module else []
    satisfied = [p for p in prereqs if p in candidate_skills]
    missing = [p for p in prereqs if p in earlier_skills and p not in candidate_skills]

    if step.is_gap:
        why = (
            f"Role requires {step.skill}. "
            f"Candidate does not have this skill (gap score: {gap_score:.2f}). "
            f"Module [{step.module.id}] covers this at {step.module.level} level "
            f"in {step.module.duration_hours} hours."
        )
    else:
        why = (
            f"{step.skill} is a prerequisite for downstream skills in the path. "
            f"Module [{step.module.id}] covers this foundation at {step.module.level} level."
        )

    return ReasoningTrace(
        module_id=step.module.id,
        module_title=step.module.title,
        gap_identified=step.skill,
        gap_score=gap_score,
        is_direct_gap=step.is_gap,
        why_included=why,
        prerequisites_satisfied=satisfied,
        prerequisites_missing=missing,
        estimated_hours=step.module.duration_hours,
        catalog_source=step.module.id,
    )


# ---------------------------------------------------------------------------
# LLM-powered trace
# ---------------------------------------------------------------------------

def _build_llm_trace(
    step: PathStep,
    gap_map: Dict[str, SkillGap],
    candidate_skills: List[str],
    catalog_context: str,
) -> Optional[ReasoningTrace]:
    """
    Generate a reasoning trace using the LLM with RAG context.

    Falls back to deterministic trace on any LLM error.
    """
    if step.module is None:
        return None

    gap = gap_map.get(step.skill)
    gap_score = gap.gap_score if gap else 0.0

    prompt = _TRACE_PROMPT.format(
        order=step.order,
        skill=step.skill,
        module_id=step.module.id,
        module_title=step.module.title,
        duration=step.module.duration_hours,
        level=step.module.level,
        is_gap=step.is_gap,
        is_gap_json=str(step.is_gap).lower(),
        gap_score=gap_score,
        known_skills=", ".join(candidate_skills) if candidate_skills else "none",
    )

    system = _SYSTEM_PROMPT.format(catalog_context=catalog_context)

    try:
        response = call_llm(prompt, system_prompt=system, json_mode=True)
        data = parse_llm_json(response)
        return ReasoningTrace(**data)
    except Exception as e:
        logger.warning("LLM trace generation failed for %s: %s", step.skill, e)
        return None


# ---------------------------------------------------------------------------
# Full pipeline
# ---------------------------------------------------------------------------

def generate_all_traces(
    path_result: LearningPathResult,
    gap_result: GapAnalysisResult,
    candidate_skills: Optional[List[str]] = None,
    use_llm: bool = True,
    max_retries: int = 1,
) -> GroundedPathway:
    """
    Generate reasoning traces for all steps in the learning path.

    Pipeline:
        1. Build RAG catalog context
        2. For each step, attempt LLM trace → fallback to deterministic
        3. Run hallucination guard on all traces
        4. Retry on failure (with deterministic traces)
        5. Return GroundedPathway

    Args:
        path_result: Output from the path planner (Phase 3).
        gap_result: Output from gap analysis (Phase 2).
        candidate_skills: List of candidate skill names.
        use_llm: Whether to attempt LLM-powered traces.
        max_retries: Number of retries on hallucination failure.

    Returns:
        GroundedPathway with reasoning traces and validation status.
    """
    candidate_skills = candidate_skills or []

    # Build gap lookup
    gap_map: Dict[str, SkillGap] = {g.skill: g for g in gap_result.gaps}

    # Build catalog context for LLM
    catalog_context = ""
    if use_llm:
        try:
            build_catalog_index()
            catalog_context = build_catalog_context(path_result.steps)
        except Exception as e:
            logger.warning("Failed to build catalog index: %s", e)
            use_llm = False

    catalog = load_catalog()
    traces: List[ReasoningTrace] = []
    earlier_skills: List[str] = []
    validation_errors: List[str] = []
    grounding_valid = False

    for step in path_result.steps:
        trace = None

        # Attempt LLM trace first
        if use_llm and step.module is not None:
            trace = _build_llm_trace(step, gap_map, candidate_skills, catalog_context)

        # Fallback to deterministic
        if trace is None:
            trace = _build_deterministic_trace(
                step, gap_map, candidate_skills, earlier_skills
            )

        if trace is not None:
            traces.append(trace)

        earlier_skills.append(step.skill)

    # Hallucination guard
    for attempt in range(max_retries + 1):
        try:
            validate_recommendations(traces, catalog)
            grounding_valid = True
            break
        except HallucinationError as e:
            validation_errors.append(str(e))
            logger.warning(
                "Hallucination guard failed (attempt %d/%d): %s",
                attempt + 1, max_retries + 1, e,
            )
            if attempt < max_retries:
                # Rebuild traces deterministically for the failing IDs
                traces = _rebuild_with_deterministic(
                    traces, e.invalid_ids, path_result.steps,
                    gap_map, candidate_skills,
                )

    return GroundedPathway(
        candidate_name=path_result.candidate_name,
        role_title=path_result.role_title,
        domain=path_result.domain,
        matched_skills=gap_result.matched_skills,
        gaps=gap_result.gaps,
        coverage_pct=gap_result.coverage_pct,
        total_required=gap_result.total_required,
        total_gaps=gap_result.total_gaps,
        steps=path_result.steps,
        reasoning_traces=traces,
        total_modules=path_result.total_modules,
        total_hours=path_result.total_hours,
        skills_added_as_prereqs=path_result.skills_added_as_prereqs,
        direct_gap_skills=path_result.direct_gap_skills,
        grounding_validated=grounding_valid,
        validation_errors=validation_errors,
    )


def _rebuild_with_deterministic(
    traces: List[ReasoningTrace],
    invalid_ids: set,
    steps: List[PathStep],
    gap_map: Dict[str, SkillGap],
    candidate_skills: List[str],
) -> List[ReasoningTrace]:
    """
    Replace traces with invalid module IDs with deterministic versions.
    """
    step_map = {s.skill: s for s in steps}
    new_traces: List[ReasoningTrace] = []
    earlier: List[str] = []

    for trace in traces:
        if trace.module_id in invalid_ids or trace.catalog_source in invalid_ids:
            step = step_map.get(trace.gap_identified)
            if step:
                det = _build_deterministic_trace(step, gap_map, candidate_skills, earlier)
                if det:
                    new_traces.append(det)
        else:
            new_traces.append(trace)
        earlier.append(trace.gap_identified)

    return new_traces

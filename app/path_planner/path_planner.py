"""
Adaptive Path Planner — topological sort + course mapper.

Given a list of ranked skill gaps and a candidate's existing skills,
this module:
1. Identifies all gap nodes in the skill graph
2. Finds missing ancestor prerequisites for each gap
3. Removes skills the candidate already has
4. Applies topological sort to determine learning order
5. Maps each skill to the best matching catalog module
"""

import json
import os
from typing import List, Dict, Set, Optional
from pathlib import Path

import networkx as nx
import numpy as np

from app.path_planner.schemas import CatalogModule, PathStep, LearningPathResult
from app.path_planner.skill_graph import (
    build_skill_graph,
    get_all_prereq_depths,
)
from app.gap_engine.schemas import SkillGap, GapAnalysisResult
from app.parser.schemas import CandidateProfile, RoleProfile
from app.normaliser.skill_normaliser import _load_model


# ---------------------------------------------------------------------------
# Catalog loading
# ---------------------------------------------------------------------------

_CATALOG_PATH = os.getenv(
    "CATALOG_PATH",
    str(Path(__file__).resolve().parents[2] / "data" / "catalog.json"),
)

_catalog_cache: Optional[List[CatalogModule]] = None


def load_catalog(path: Optional[str] = None) -> List[CatalogModule]:
    """Load and cache the course module catalog from JSON."""
    global _catalog_cache

    if _catalog_cache is not None and path is None:
        return _catalog_cache

    catalog_path = path or _CATALOG_PATH
    with open(catalog_path, "r", encoding="utf-8") as f:
        raw = json.load(f)

    modules = [CatalogModule(**entry) for entry in raw]

    if path is None:
        _catalog_cache = modules

    return modules


# ---------------------------------------------------------------------------
# Core path planning algorithm
# ---------------------------------------------------------------------------

def plan_learning_path(
    gap_skills: List[str],
    candidate_skills: Set[str],
    skill_graph: nx.DiGraph,
) -> Dict[str, object]:
    """
    Generate an ordered learning path from gap skills.

    Algorithm:
        1. For each gap skill present in the graph, find all ancestors.
        2. Collect missing ancestors (not in candidate_skills).
        3. Union gap skills + missing ancestors.
        4. Remove anything the candidate already knows.
        5. Build a subgraph of the remaining skills and topologically sort.
        6. Skills NOT in the graph are appended at the end (isolated skills).

    Args:
        gap_skills: List of skill names identified as gaps.
        candidate_skills: Set of skill names the candidate already has.
        skill_graph: The prerequisite DAG for the relevant domain.

    Returns:
        Dict with keys:
            - "ordered_path": list of skill names in learning order
            - "prereq_additions": list of skills added as missing ancestors
            - "direct_gaps": list of original gap skills in the path
    """
    skills_to_learn: Set[str] = set()
    prereq_additions: Set[str] = set()
    direct_gaps_in_path: Set[str] = set()

    for skill in gap_skills:
        # Always add the gap itself
        skills_to_learn.add(skill)
        direct_gaps_in_path.add(skill)

        if skill in skill_graph:
            # Find transitive prerequisites (ancestors)
            ancestors = nx.ancestors(skill_graph, skill)
            missing_ancestors = ancestors - candidate_skills
            skills_to_learn.update(missing_ancestors)
            prereq_additions.update(missing_ancestors)

    # Remove skills the candidate already has
    skills_to_learn -= candidate_skills

    # Also remove prereq additions that ended up being direct gaps
    prereq_additions -= direct_gaps_in_path

    # Separate graph-connected vs isolated skills
    in_graph = {s for s in skills_to_learn if s in skill_graph}
    isolated = skills_to_learn - in_graph

    # Topological sort on subgraph of skills to learn
    ordered_path: List[str] = []
    if in_graph:
        subgraph = skill_graph.subgraph(in_graph)
        ordered_path = list(nx.topological_sort(subgraph))

    # Append isolated skills at the end (alphabetical for determinism)
    ordered_path.extend(sorted(isolated))

    return {
        "ordered_path": ordered_path,
        "prereq_additions": sorted(prereq_additions),
        "direct_gaps": sorted(direct_gaps_in_path - candidate_skills),
    }


# ---------------------------------------------------------------------------
# Course mapper — match skills to catalog modules
# ---------------------------------------------------------------------------

def map_to_catalog(
    ordered_skills: List[str],
    catalog: List[CatalogModule],
    threshold: float = 0.60,
) -> List[Optional[CatalogModule]]:
    """
    Map each skill in the ordered path to the best matching catalog module.

    Uses embedding similarity so that slight name differences (e.g.,
    "Python basics" vs "Python") still find the right module.

    Args:
        ordered_skills: Skills in learning order.
        catalog: List of CatalogModule objects.
        threshold: Minimum similarity to accept a match.

    Returns:
        List of CatalogModule or None (one per input skill, same order).
    """
    if not ordered_skills or not catalog:
        return [None] * len(ordered_skills)

    model = _load_model()
    catalog_skill_names = [m.skill for m in catalog]

    skill_embs = model.encode(ordered_skills, convert_to_numpy=True)
    catalog_embs = model.encode(catalog_skill_names, convert_to_numpy=True)

    # Similarity matrix: (num_skills, num_catalog)
    sim_matrix = np.dot(skill_embs, catalog_embs.T)

    result: List[Optional[CatalogModule]] = []
    used_ids: set = set()  # avoid duplicate module assignments

    for i in range(len(ordered_skills)):
        # Sort catalog indices by similarity (descending)
        ranked_indices = np.argsort(sim_matrix[i])[::-1]

        matched = None
        for idx in ranked_indices:
            idx = int(idx)
            score = float(sim_matrix[i][idx])
            if score < threshold:
                break
            if catalog[idx].id not in used_ids:
                matched = catalog[idx]
                used_ids.add(catalog[idx].id)
                break

        result.append(matched)

    return result


# ---------------------------------------------------------------------------
# Full pipeline
# ---------------------------------------------------------------------------

def run_path_planner(
    gap_result: GapAnalysisResult,
    candidate_profile: CandidateProfile,
    catalog_path: Optional[str] = None,
) -> LearningPathResult:
    """
    Run the full adaptive path planning pipeline:
        1. Build skill graph for the role's domain
        2. Extract candidate's known skills
        3. Plan learning path (ancestor expansion + topo sort)
        4. Map skills to catalog modules
        5. Assemble LearningPathResult

    Args:
        gap_result: Output from the gap analysis engine (Phase 2).
        candidate_profile: Parsed candidate data.
        catalog_path: Optional override for the catalog JSON path.

    Returns:
        LearningPathResult with ordered steps and metadata.
    """
    domain = gap_result.domain or "technical"

    # 1. Build skill graph
    skill_graph = build_skill_graph(domain)

    # 2. Candidate's known skills (normalised names)
    candidate_skill_names = {s.name for s in candidate_profile.skills}

    # 3. Extract gap skill names
    gap_skill_names = [g.skill for g in gap_result.gaps]

    # 4. Plan path
    plan = plan_learning_path(gap_skill_names, candidate_skill_names, skill_graph)

    # 5. Load catalog and map
    catalog = load_catalog(catalog_path)
    modules = map_to_catalog(plan["ordered_path"], catalog)

    # 6. Build steps
    direct_gap_set = set(plan["direct_gaps"])
    steps: List[PathStep] = []
    total_hours = 0

    for idx, (skill, module) in enumerate(zip(plan["ordered_path"], modules)):
        is_gap = skill in direct_gap_set
        reason = (
            f"Direct skill gap identified in role requirements"
            if is_gap
            else f"Missing prerequisite needed before learning downstream skills"
        )

        step = PathStep(
            order=idx + 1,
            skill=skill,
            is_gap=is_gap,
            module=module,
            reason=reason,
        )
        steps.append(step)

        if module:
            total_hours += module.duration_hours

    return LearningPathResult(
        candidate_name=gap_result.candidate_name,
        role_title=gap_result.role_title,
        domain=domain,
        steps=steps,
        total_modules=len([s for s in steps if s.module is not None]),
        total_hours=total_hours,
        skills_added_as_prereqs=plan["prereq_additions"],
        direct_gap_skills=plan["direct_gaps"],
    )

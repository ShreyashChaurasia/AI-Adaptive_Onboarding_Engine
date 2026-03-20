"""
Adaptive Path Planner — generates ordered learning paths from skill gaps.

Uses the skill graph DAG to:
1. Find all missing ancestor prerequisites for each gap
2. Remove skills the candidate already has
3. Apply topological sort for correct learning order
4. Map skills to catalog course modules
"""

import json
from typing import List, Dict, Optional, Any
from pathlib import Path

import networkx as nx

from app.path_planner.skill_graph import build_skill_graph, SKILL_HOURS


# ---------------------------------------------------------------------------
# Catalog loader
# ---------------------------------------------------------------------------

_catalog: Optional[List[Dict[str, Any]]] = None

CATALOG_PATH = Path(__file__).resolve().parents[2] / "data" / "catalog.json"


def _load_catalog() -> List[Dict[str, Any]]:
    """Load course catalog from JSON file."""
    global _catalog
    if _catalog is not None:
        return _catalog

    if not CATALOG_PATH.exists():
        _catalog = []
        return _catalog

    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        _catalog = json.load(f)
    return _catalog


def find_catalog_module(skill_name: str) -> Optional[Dict[str, Any]]:
    """
    Find the best catalog module for a given skill.

    Args:
        skill_name: The canonical skill name to search for.

    Returns:
        Catalog module dict or None if not found.
    """
    catalog = _load_catalog()
    # Exact match first
    for module in catalog:
        if module.get("skill", "").lower() == skill_name.lower():
            return module

    # Partial match fallback
    for module in catalog:
        if skill_name.lower() in module.get("skill", "").lower():
            return module
        if skill_name.lower() in module.get("title", "").lower():
            return module

    return None


# ---------------------------------------------------------------------------
# Core path planning
# ---------------------------------------------------------------------------

def plan_learning_path(
    gap_skills: List[str],
    candidate_skills: List[str],
    domain: str = "technical",
) -> List[Dict[str, Any]]:
    """
    Generate an ordered learning path from skill gaps.

    Algorithm:
    1. Build the skill graph for the given domain
    2. For each gap skill, find all missing ancestor prerequisites
    3. Compute the full set of skills to learn
    4. Remove skills the candidate already has
    5. Topological sort for correct learning order
    6. Map each skill to a catalog module

    Args:
        gap_skills: List of skill names the candidate is missing.
        candidate_skills: List of skill names the candidate already has.
        domain: Domain for prerequisite graph selection.

    Returns:
        Ordered list of learning path entries:
        [{"skill", "order", "estimated_hours", "level", "catalog_module", "is_prerequisite"}]
    """
    graph = build_skill_graph(domain)
    candidate_set = {s.lower() for s in candidate_skills}

    # Collect all skills to learn (gaps + their missing prerequisites)
    skills_to_learn = set()
    original_gaps = {s.lower() for s in gap_skills}

    for gap in gap_skills:
        # Find matching node in graph (case-insensitive)
        graph_node = _find_graph_node(graph, gap)
        if graph_node:
            # Find all ancestors (prerequisites) that the candidate is missing
            ancestors = nx.ancestors(graph, graph_node)
            for ancestor in ancestors:
                if ancestor.lower() not in candidate_set:
                    skills_to_learn.add(ancestor)
            skills_to_learn.add(graph_node)
        else:
            # Skill not in the graph — still add it
            skills_to_learn.add(gap)

    # Remove skills the candidate already has
    skills_to_learn = {
        s for s in skills_to_learn
        if s.lower() not in candidate_set
    }

    if not skills_to_learn:
        return []

    # Build subgraph and topological sort
    graph_skills = {s for s in skills_to_learn if s in graph}
    non_graph_skills = skills_to_learn - graph_skills

    ordered_path = []
    if graph_skills:
        subgraph = graph.subgraph(graph_skills)
        try:
            ordered_path = list(nx.topological_sort(subgraph))
        except nx.NetworkXUnfeasible:
            # Cycle detected (shouldn't happen in DAG) — fall back to list
            ordered_path = list(graph_skills)

    # Append non-graph skills at the end
    ordered_path.extend(sorted(non_graph_skills))

    # Build result with catalog mapping
    result = []
    for i, skill in enumerate(ordered_path):
        catalog_module = find_catalog_module(skill)
        is_prereq = skill.lower() not in original_gaps

        entry = {
            "skill": skill,
            "order": i + 1,
            "is_prerequisite": is_prereq,
            "estimated_hours": SKILL_HOURS.get("intermediate", 10),
            "level": "intermediate",
        }

        if catalog_module:
            entry["catalog_module"] = {
                "id": catalog_module["id"],
                "title": catalog_module["title"],
                "duration_hours": catalog_module["duration_hours"],
                "level": catalog_module["level"],
                "prerequisites": catalog_module.get("prerequisites", []),
            }
            entry["estimated_hours"] = catalog_module["duration_hours"]
            entry["level"] = catalog_module["level"]

        result.append(entry)

    return result


def _find_graph_node(graph: nx.DiGraph, skill_name: str) -> Optional[str]:
    """Find a node in the graph by case-insensitive match."""
    for node in graph.nodes():
        if node.lower() == skill_name.lower():
            return node
    return None


# ---------------------------------------------------------------------------
# Compute total stats
# ---------------------------------------------------------------------------

def compute_path_stats(path: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Compute summary statistics for a learning path.

    Returns:
        Dict with total_hours, total_modules, prerequisite_count, gap_count.
    """
    total_hours = sum(entry["estimated_hours"] for entry in path)
    prereq_count = sum(1 for entry in path if entry["is_prerequisite"])
    gap_count = sum(1 for entry in path if not entry["is_prerequisite"])

    return {
        "total_hours": total_hours,
        "total_modules": len(path),
        "prerequisite_modules": prereq_count,
        "gap_modules": gap_count,
    }

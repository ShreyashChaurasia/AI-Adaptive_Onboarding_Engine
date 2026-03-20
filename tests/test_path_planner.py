"""
Tests for the adaptive path planner (Phase 3).
No LLM required — uses hardcoded skills, the skill graph, and catalog.
"""

import pytest
import networkx as nx
from pathlib import Path

from app.path_planner.skill_graph import (
    build_skill_graph,
    get_prereq_depth,
    get_all_prereq_depths,
    get_available_domains,
)
from app.path_planner.path_planner import (
    load_catalog,
    plan_learning_path,
    map_to_catalog,
)


# ===================================================================
# Skill graph tests
# ===================================================================

class TestSkillGraph:
    """Test DAG construction and properties."""

    def test_builds_technical_graph(self):
        """Technical graph should build without errors."""
        G = build_skill_graph("technical")
        assert isinstance(G, nx.DiGraph)
        assert len(G.nodes) > 0
        assert len(G.edges) > 0

    def test_builds_operational_graph(self):
        """Operational graph should build without errors."""
        G = build_skill_graph("operational")
        assert isinstance(G, nx.DiGraph)
        assert len(G.nodes) > 0

    def test_builds_desk_admin_graph(self):
        """Desk admin graph should build without errors."""
        G = build_skill_graph("desk_admin")
        assert isinstance(G, nx.DiGraph)
        assert len(G.nodes) > 0

    def test_invalid_domain_raises(self):
        """Unknown domain should raise ValueError."""
        with pytest.raises(ValueError, match="Unknown domain"):
            build_skill_graph("alien_tech")

    def test_is_dag(self):
        """All domain graphs must be valid DAGs (no cycles)."""
        for domain in get_available_domains():
            G = build_skill_graph(domain)
            assert nx.is_directed_acyclic_graph(G), f"{domain} graph has a cycle!"

    def test_technical_has_key_edges(self):
        """Technical graph should contain known prerequisite edges."""
        G = build_skill_graph("technical")
        assert G.has_edge("Python basics", "NumPy")
        assert G.has_edge("Machine Learning", "Deep Learning")
        assert G.has_edge("Docker", "Kubernetes")
        assert G.has_edge("Deep Learning", "PyTorch")

    def test_operational_has_key_edges(self):
        """Operational graph should contain known prerequisite edges."""
        G = build_skill_graph("operational")
        assert G.has_edge("Safety Compliance", "Quality Control")
        assert G.has_edge("Quality Control", "Lean Manufacturing")


class TestPrereqDepth:
    """Test prerequisite depth computation."""

    def test_root_node_depth_is_zero(self):
        """A skill with no prerequisites has depth 0."""
        G = build_skill_graph("technical")
        assert get_prereq_depth(G, "Python basics") == 0
        assert get_prereq_depth(G, "SQL") == 0

    def test_leaf_node_has_positive_depth(self):
        """A deep skill should have depth > 0."""
        G = build_skill_graph("technical")
        depth = get_prereq_depth(G, "PyTorch")
        assert depth >= 2  # Deep Learning -> Machine Learning -> ...

    def test_unknown_skill_depth_is_zero(self):
        """A skill not in the graph returns depth 0."""
        G = build_skill_graph("technical")
        assert get_prereq_depth(G, "Basket Weaving") == 0

    def test_all_depths_consistent(self):
        """get_all_prereq_depths values should match individual queries."""
        G = build_skill_graph("technical")
        depths = get_all_prereq_depths(G)
        for skill, depth in depths.items():
            assert depth == get_prereq_depth(G, skill)


# ===================================================================
# Path planning tests
# ===================================================================

class TestPlanLearningPath:
    """Test the core path planning algorithm."""

    def test_simple_gap_no_missing_prereqs(self):
        """Gap skill Python basics (root node) — no prereqs needed."""
        G = build_skill_graph("technical")
        result = plan_learning_path(
            gap_skills=["Python basics"],
            candidate_skills=set(),
            skill_graph=G,
        )
        assert "Python basics" in result["ordered_path"]
        assert len(result["prereq_additions"]) == 0

    def test_ancestors_added_for_deep_gap(self):
        """Gap skill PyTorch should pull in missing ancestors."""
        G = build_skill_graph("technical")
        result = plan_learning_path(
            gap_skills=["PyTorch"],
            candidate_skills=set(),
            skill_graph=G,
        )
        path = result["ordered_path"]
        # PyTorch needs Deep Learning → Machine Learning → Data Cleaning/Statistics → ...
        assert "Deep Learning" in path
        assert "Machine Learning" in path
        assert "PyTorch" in path
        # PyTorch must come after Deep Learning
        assert path.index("Deep Learning") < path.index("PyTorch")

    def test_candidate_skills_excluded(self):
        """Skills the candidate already has should not appear in the path."""
        G = build_skill_graph("technical")
        result = plan_learning_path(
            gap_skills=["PyTorch"],
            candidate_skills={"Python basics", "NumPy", "Statistics"},
            skill_graph=G,
        )
        path = result["ordered_path"]
        assert "Python basics" not in path
        assert "NumPy" not in path
        assert "Statistics" not in path
        assert "PyTorch" in path

    def test_topological_order(self):
        """Output should respect topological ordering."""
        G = build_skill_graph("technical")
        result = plan_learning_path(
            gap_skills=["Kubernetes"],
            candidate_skills=set(),
            skill_graph=G,
        )
        path = result["ordered_path"]
        # Linux → Docker → Kubernetes
        assert path.index("Linux") < path.index("Docker")
        assert path.index("Docker") < path.index("Kubernetes")

    def test_empty_gaps(self):
        """No gaps → empty path."""
        G = build_skill_graph("technical")
        result = plan_learning_path(
            gap_skills=[],
            candidate_skills={"Python basics"},
            skill_graph=G,
        )
        assert result["ordered_path"] == []

    def test_isolated_skill_appended(self):
        """A gap skill NOT in the graph is appended at the end."""
        G = build_skill_graph("technical")
        result = plan_learning_path(
            gap_skills=["Quantum Computing"],
            candidate_skills=set(),
            skill_graph=G,
        )
        assert "Quantum Computing" in result["ordered_path"]

    def test_multiple_gaps_merge_prereqs(self):
        """Multiple gaps sharing prerequisites should not duplicate them."""
        G = build_skill_graph("technical")
        result = plan_learning_path(
            gap_skills=["PyTorch", "TensorFlow"],
            candidate_skills=set(),
            skill_graph=G,
        )
        path = result["ordered_path"]
        # Both need Deep Learning — should appear only once
        assert path.count("Deep Learning") == 1
        assert "PyTorch" in path
        assert "TensorFlow" in path


# ===================================================================
# Course mapper tests
# ===================================================================

class TestCourseMapper:
    """Test catalog loading and skill-to-module matching."""

    def test_catalog_loads(self):
        """Catalog should load without errors."""
        catalog = load_catalog()
        assert len(catalog) > 0
        assert catalog[0].id.startswith("MOD-")

    def test_exact_skill_match(self):
        """A skill named exactly as in the catalog should match."""
        catalog = load_catalog()
        modules = map_to_catalog(["Docker"], catalog)
        assert modules[0] is not None
        assert modules[0].skill == "Docker"

    def test_multiple_skills_mapped(self):
        """Multiple skills should each get a module."""
        catalog = load_catalog()
        modules = map_to_catalog(["Python basics", "Docker", "Machine Learning"], catalog)
        assert len(modules) == 3
        for m in modules:
            assert m is not None

    def test_no_duplicate_modules(self):
        """Each catalog module should be assigned at most once."""
        catalog = load_catalog()
        modules = map_to_catalog(
            ["Python basics", "Python basics"],
            catalog,
        )
        ids = [m.id for m in modules if m is not None]
        assert len(ids) == len(set(ids))

    def test_empty_skills_returns_nones(self):
        """Empty input returns empty list."""
        catalog = load_catalog()
        modules = map_to_catalog([], catalog)
        assert modules == []

    def test_unknown_skill_returns_none(self):
        """A skill with no catalog match returns None."""
        catalog = load_catalog()
        modules = map_to_catalog(["Underwater Basket Weaving"], catalog)
        assert modules[0] is None


# ===================================================================
# Operational / desk_admin domain tests
# ===================================================================

class TestCrossDomain:
    """Test that path planning works across domains."""

    def test_operational_path(self):
        """Operational domain gap should produce a valid path."""
        G = build_skill_graph("operational")
        result = plan_learning_path(
            gap_skills=["Six Sigma"],
            candidate_skills=set(),
            skill_graph=G,
        )
        path = result["ordered_path"]
        assert "Six Sigma" in path
        assert "Quality Control" in path
        # Quality Control before Six Sigma
        assert path.index("Quality Control") < path.index("Six Sigma")

    def test_desk_admin_path(self):
        """Desk admin domain gap should produce a valid path."""
        G = build_skill_graph("desk_admin")
        result = plan_learning_path(
            gap_skills=["Financial Analysis"],
            candidate_skills=set(),
            skill_graph=G,
        )
        path = result["ordered_path"]
        assert "Financial Analysis" in path
        assert "Excel" in path or "Accounting" in path

"""
Tests for the LLM reasoning and grounding layer (Phase 4).
No live LLM required — tests use deterministic fallback mode and mock data.
"""

import pytest
from app.llm_layer.schemas import ReasoningTrace, GroundedPathway
from app.llm_layer.rag import (
    build_catalog_index,
    retrieve_modules,
    build_catalog_context,
    _module_text,
)
from app.llm_layer.hallucination_guard import (
    validate_recommendations,
    HallucinationError,
    extract_module_ids,
)
from app.llm_layer.reasoning_trace import (
    _build_deterministic_trace,
    generate_all_traces,
)
from app.path_planner.schemas import CatalogModule, PathStep, LearningPathResult
from app.path_planner.path_planner import load_catalog
from app.gap_engine.schemas import SkillGap, GapAnalysisResult


# ===================================================================
# Fixtures
# ===================================================================

@pytest.fixture(scope="module")
def catalog():
    return load_catalog()


@pytest.fixture
def sample_module():
    return CatalogModule(
        id="MOD-024",
        skill="Docker",
        title="Containerisation with Docker",
        duration_hours=6,
        level="intermediate",
        domain="technical",
        prerequisites=["Linux"],
    )


@pytest.fixture
def sample_step(sample_module):
    return PathStep(
        order=1,
        skill="Docker",
        is_gap=True,
        module=sample_module,
        reason="Direct skill gap",
    )


@pytest.fixture
def sample_gap_map():
    return {
        "Docker": SkillGap(skill="Docker", gap_score=0.85, is_required=True),
        "Kubernetes": SkillGap(skill="Kubernetes", gap_score=0.95, is_required=True),
    }


@pytest.fixture
def sample_path_result():
    docker_mod = CatalogModule(
        id="MOD-024", skill="Docker", title="Containerisation with Docker",
        duration_hours=6, level="intermediate", domain="technical",
        prerequisites=["Linux"],
    )
    k8s_mod = CatalogModule(
        id="MOD-025", skill="Kubernetes", title="Container Orchestration with Kubernetes",
        duration_hours=10, level="advanced", domain="technical",
        prerequisites=["Docker"],
    )
    return LearningPathResult(
        candidate_name="Test User",
        role_title="DevOps Engineer",
        domain="technical",
        steps=[
            PathStep(order=1, skill="Docker", is_gap=True, module=docker_mod,
                     reason="Direct gap"),
            PathStep(order=2, skill="Kubernetes", is_gap=True, module=k8s_mod,
                     reason="Direct gap"),
        ],
        total_modules=2,
        total_hours=16,
        skills_added_as_prereqs=[],
        direct_gap_skills=["Docker", "Kubernetes"],
    )


@pytest.fixture
def sample_gap_result():
    return GapAnalysisResult(
        candidate_name="Test User",
        role_title="DevOps Engineer",
        domain="technical",
        gaps=[
            SkillGap(skill="Docker", gap_score=0.85, is_required=True),
            SkillGap(skill="Kubernetes", gap_score=0.95, is_required=True),
        ],
        coverage_pct=60.0,
        total_required=5,
        total_gaps=2,
    )


# ===================================================================
# RAG tests
# ===================================================================

class TestRAG:
    """Test FAISS-backed catalog retrieval."""

    def test_build_catalog_index(self, catalog):
        """Index builds without errors."""
        build_catalog_index(catalog)

    def test_retrieve_returns_results(self, catalog):
        """Retrieval returns at least one result."""
        build_catalog_index(catalog)
        results = retrieve_modules("Docker", top_k=3)
        assert len(results) > 0

    def test_retrieve_top_result_relevant(self, catalog):
        """Top result should be the most relevant module."""
        build_catalog_index(catalog)
        results = retrieve_modules("Docker", top_k=3)
        top_module, top_score = results[0]
        assert top_module.skill == "Docker"
        assert top_score > 0.5

    def test_retrieve_respects_top_k(self, catalog):
        """Results should not exceed top_k."""
        build_catalog_index(catalog)
        results = retrieve_modules("Python", top_k=2)
        assert len(results) <= 2

    def test_build_catalog_context_returns_string(self, catalog):
        """Context builder should return a non-empty string."""
        build_catalog_index(catalog)
        step = PathStep(
            order=1, skill="Docker", is_gap=True,
            module=None, reason="test",
        )
        context = build_catalog_context([step])
        assert isinstance(context, str)
        assert len(context) > 0

    def test_module_text_format(self, sample_module):
        """Module text should include key fields."""
        text = _module_text(sample_module)
        assert "Docker" in text
        assert "Containerisation" in text
        assert "intermediate" in text


# ===================================================================
# Hallucination guard tests
# ===================================================================

class TestHallucinationGuard:
    """Test module ID validation."""

    def test_valid_traces_pass(self, catalog):
        """Valid module IDs should pass validation."""
        traces = [
            ReasoningTrace(
                module_id="MOD-024", module_title="Docker", gap_identified="Docker",
                gap_score=0.8, why_included="test", estimated_hours=6,
                catalog_source="MOD-024",
            ),
        ]
        assert validate_recommendations(traces, catalog) is True

    def test_invalid_id_raises(self, catalog):
        """An invalid module ID should raise HallucinationError."""
        traces = [
            ReasoningTrace(
                module_id="MOD-999", module_title="Fake", gap_identified="Fake",
                gap_score=0.5, why_included="test", estimated_hours=1,
                catalog_source="MOD-999",
            ),
        ]
        with pytest.raises(HallucinationError) as exc_info:
            validate_recommendations(traces, catalog)
        assert "MOD-999" in str(exc_info.value.invalid_ids)

    def test_mixed_valid_invalid_raises(self, catalog):
        """Mix of valid and invalid IDs should still raise."""
        traces = [
            ReasoningTrace(
                module_id="MOD-024", module_title="Docker", gap_identified="Docker",
                gap_score=0.8, why_included="test", estimated_hours=6,
                catalog_source="MOD-024",
            ),
            ReasoningTrace(
                module_id="MOD-888", module_title="Imagined", gap_identified="X",
                gap_score=0.5, why_included="test", estimated_hours=1,
                catalog_source="MOD-888",
            ),
        ]
        with pytest.raises(HallucinationError):
            validate_recommendations(traces, catalog)

    def test_empty_traces_pass(self, catalog):
        """No traces → no validation errors (vacuously true)."""
        assert validate_recommendations([], catalog) is True

    def test_extract_module_ids(self):
        """Should extract MOD-XXX patterns from text."""
        text = "The pathway includes MOD-024 and MOD-025, also see MOD-001."
        ids = extract_module_ids(text)
        assert ids == {"MOD-024", "MOD-025", "MOD-001"}

    def test_extract_no_ids(self):
        """No MOD-XXX patterns → empty set."""
        ids = extract_module_ids("No modules mentioned here.")
        assert ids == set()


# ===================================================================
# Deterministic trace tests
# ===================================================================

class TestDeterministicTrace:
    """Test the non-LLM fallback trace builder."""

    def test_produces_valid_trace(self, sample_step, sample_gap_map):
        """Should produce a ReasoningTrace with all required fields."""
        trace = _build_deterministic_trace(
            step=sample_step,
            gap_map=sample_gap_map,
            candidate_skills=["Linux"],
            earlier_skills=[],
        )
        assert trace is not None
        assert trace.module_id == "MOD-024"
        assert trace.gap_identified == "Docker"
        assert trace.estimated_hours == 6
        assert trace.catalog_source == "MOD-024"

    def test_gap_score_populated(self, sample_step, sample_gap_map):
        """Gap score should come from the gap map."""
        trace = _build_deterministic_trace(
            sample_step, sample_gap_map, [], [],
        )
        assert trace.gap_score == 0.85

    def test_prerequisite_classification(self, sample_step, sample_gap_map):
        """Should classify prerequisites as satisfied vs. covered earlier."""
        trace = _build_deterministic_trace(
            step=sample_step,
            gap_map=sample_gap_map,
            candidate_skills=["Linux"],
            earlier_skills=[],
        )
        assert "Linux" in trace.prerequisites_satisfied

    def test_no_module_returns_none(self, sample_gap_map):
        """Step with no module assigned should return None."""
        step = PathStep(order=1, skill="Telepathy", is_gap=True, module=None, reason="test")
        trace = _build_deterministic_trace(step, sample_gap_map, [], [])
        assert trace is None

    def test_prereq_step_explanation(self, sample_gap_map):
        """Non-gap (prerequisite) step should have a different explanation."""
        mod = CatalogModule(
            id="MOD-004", skill="Linux", title="Linux CLI",
            duration_hours=4, level="beginner", domain="technical",
            prerequisites=[],
        )
        step = PathStep(order=1, skill="Linux", is_gap=False, module=mod, reason="prereq")
        trace = _build_deterministic_trace(step, sample_gap_map, [], [])
        assert "prerequisite" in trace.why_included.lower()


# ===================================================================
# Full pipeline tests (deterministic mode)
# ===================================================================

class TestGenerateAllTraces:
    """Test the full trace generation pipeline using deterministic fallback."""

    def test_produces_grounded_pathway(self, sample_path_result, sample_gap_result):
        """Should return a GroundedPathway with traces."""
        result = generate_all_traces(
            path_result=sample_path_result,
            gap_result=sample_gap_result,
            candidate_skills=["Linux"],
            use_llm=False,
        )
        assert isinstance(result, GroundedPathway)
        assert len(result.reasoning_traces) == 2
        assert result.grounding_validated is True

    def test_trace_count_matches_steps(self, sample_path_result, sample_gap_result):
        """Number of traces should match number of steps with modules."""
        result = generate_all_traces(
            sample_path_result, sample_gap_result,
            use_llm=False,
        )
        steps_with_modules = [s for s in sample_path_result.steps if s.module]
        assert len(result.reasoning_traces) == len(steps_with_modules)

    def test_all_module_ids_valid(self, sample_path_result, sample_gap_result):
        """All trace module IDs should match catalog IDs."""
        result = generate_all_traces(
            sample_path_result, sample_gap_result,
            use_llm=False,
        )
        catalog = load_catalog()
        catalog_ids = {m.id for m in catalog}
        for trace in result.reasoning_traces:
            assert trace.module_id in catalog_ids
            assert trace.catalog_source in catalog_ids

    def test_validation_metadata(self, sample_path_result, sample_gap_result):
        """Grounding validated should be True with valid deterministic traces."""
        result = generate_all_traces(
            sample_path_result, sample_gap_result,
            use_llm=False,
        )
        assert result.grounding_validated is True
        assert result.validation_errors == []

    def test_gap_summary_is_propagated(self, sample_path_result, sample_gap_result):
        """Learning-path responses should carry real gap-analysis data for the UI."""
        result = generate_all_traces(
            sample_path_result, sample_gap_result,
            use_llm=False,
        )
        assert result.coverage_pct == sample_gap_result.coverage_pct
        assert result.total_required == sample_gap_result.total_required
        assert result.total_gaps == sample_gap_result.total_gaps
        assert result.gaps == sample_gap_result.gaps

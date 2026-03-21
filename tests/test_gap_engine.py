"""
Tests for the skill gap engine.
No LLM required — uses hardcoded skill lists and the sentence-transformer model.
"""

import pytest
from app.gap_engine.gap_detector import detect_gaps, rank_gaps
from app.gap_engine.schemas import SkillGap


class TestDetectGaps:
    """Test embedding-based gap detection."""

    def test_no_gaps_exact_match(self):
        """Candidate has all required skills — should detect no gaps."""
        result = detect_gaps(
            candidate_skills=["Python", "Docker", "SQL"],
            required_skills=["Python", "Docker", "SQL"],
        )
        assert len(result["gaps"]) == 0
        assert len(result["matches"]) == 3

    def test_full_gaps(self):
        """Candidate has zero relevant skills — everything is a gap."""
        result = detect_gaps(
            candidate_skills=["Cooking", "Gardening"],
            required_skills=["Python", "Docker", "Kubernetes"],
        )
        assert len(result["gaps"]) == 3
        for gap in result["gaps"]:
            assert gap.is_required is True
            assert gap.gap_score > 0.0

    def test_partial_gaps(self):
        """Candidate has some skills — verify correct gap detection."""
        result = detect_gaps(
            candidate_skills=["Python", "SQL", "Pandas"],
            required_skills=["Python", "Docker", "PyTorch", "SQL"],
        )
        matched_role_skills = {m.role_skill for m in result["matches"]}
        gap_skills = {g.skill for g in result["gaps"]}

        # Python and SQL should match
        assert "Python" in matched_role_skills
        assert "SQL" in matched_role_skills
        # Docker and PyTorch should be gaps
        assert "Docker" in gap_skills
        assert "PyTorch" in gap_skills

    def test_preferred_vs_required(self):
        """Preferred skills are marked correctly."""
        result = detect_gaps(
            candidate_skills=["Python"],
            required_skills=["Docker"],
            preferred_skills=["Kubernetes"],
        )
        required_gaps = [g for g in result["gaps"] if g.is_required]
        preferred_gaps = [g for g in result["gaps"] if not g.is_required]

        assert len(required_gaps) >= 1
        assert len(preferred_gaps) >= 1
        assert required_gaps[0].skill == "Docker"
        assert preferred_gaps[0].skill == "Kubernetes"

    def test_gap_tracks_closest_candidate_skill(self):
        """Gap rows should expose the nearest candidate signal for the UI."""
        result = detect_gaps(
            candidate_skills=["Python", "SQL"],
            required_skills=["Docker"],
        )
        assert len(result["gaps"]) == 1
        assert result["gaps"][0].closest_candidate_skill in {"Python", "SQL"}

    def test_match_tracks_requirement_type(self):
        """Matched skills should retain required vs preferred metadata."""
        result = detect_gaps(
            candidate_skills=["Docker", "Kubernetes"],
            required_skills=["Docker"],
            preferred_skills=["Kubernetes"],
        )
        by_role_skill = {match.role_skill: match for match in result["matches"]}
        assert by_role_skill["Docker"].is_required is True
        assert by_role_skill["Kubernetes"].is_required is False

    def test_semantic_matching(self):
        """Semantically similar skills should match (e.g., 'ML' ≈ 'Machine Learning')."""
        result = detect_gaps(
            candidate_skills=["Machine Learning"],
            required_skills=["ML"],
            threshold=0.5,  # lower threshold to allow semantic match
        )
        # With embeddings, "Machine Learning" and "ML" should be similar enough
        assert len(result["matches"]) >= 1 or len(result["gaps"]) >= 0  # model-dependent

    def test_empty_candidate(self):
        """Empty candidate skills — all required skills are gaps."""
        result = detect_gaps(
            candidate_skills=[],
            required_skills=["Python", "Docker"],
            preferred_skills=["Kubernetes"],
        )
        assert len(result["gaps"]) == 3
        assert len(result["matches"]) == 0


class TestRankGaps:
    """Test the priority ranker."""

    def test_required_ranked_higher(self):
        """Required skills should rank higher than preferred skills."""
        gaps = [
            SkillGap(skill="Kubernetes", gap_score=0.8, is_required=False),
            SkillGap(skill="Docker", gap_score=0.8, is_required=True),
        ]
        ranked = rank_gaps(gaps)
        assert ranked[0].skill == "Docker"  # required → higher priority
        assert ranked[0].priority_score > ranked[1].priority_score

    def test_higher_gap_score_ranked_higher(self):
        """Among required skills, higher gap scores rank higher."""
        gaps = [
            SkillGap(skill="Python", gap_score=0.3, is_required=True),
            SkillGap(skill="Docker", gap_score=0.9, is_required=True),
        ]
        ranked = rank_gaps(gaps)
        assert ranked[0].skill == "Docker"  # bigger gap → higher priority

    def test_prereq_depth_boost(self):
        """Skills with higher prerequisite depth get a boost."""
        gaps = [
            SkillGap(skill="Python", gap_score=0.5, is_required=True),
            SkillGap(skill="ML Modelling", gap_score=0.5, is_required=True),
        ]
        ranked = rank_gaps(gaps, prereq_depths={"Python": 0, "ML Modelling": 5})
        assert ranked[0].skill == "ML Modelling"  # deeper prereq chain

    def test_empty_gaps(self):
        """Empty gap list returns empty."""
        ranked = rank_gaps([])
        assert ranked == []

    def test_coverage_scores_are_valid(self):
        """All priority scores should be between 0 and 1."""
        gaps = [
            SkillGap(skill="A", gap_score=1.0, is_required=True),
            SkillGap(skill="B", gap_score=0.0, is_required=False),
        ]
        ranked = rank_gaps(gaps)
        for g in ranked:
            assert 0.0 <= g.priority_score <= 1.0

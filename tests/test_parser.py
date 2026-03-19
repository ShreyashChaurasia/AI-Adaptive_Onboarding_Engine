"""
Tests for the resume and JD parsers.

Tests marked with @pytest.mark.llm require Ollama + llama3 running locally.
Run without LLM tests: pytest tests/test_parser.py -m "not llm"
"""

import pytest
from app.parser.schemas import CandidateProfile, RoleProfile, Skill, Education


# ---------------------------------------------------------------------------
# Schema validation tests (no LLM needed)
# ---------------------------------------------------------------------------

class TestSchemas:
    """Test Pydantic schema validation."""

    def test_skill_defaults(self):
        s = Skill(name="Python")
        assert s.name == "Python"
        assert s.level == "beginner"
        assert s.years is None

    def test_skill_full(self):
        s = Skill(name="Docker", years=2, level="intermediate")
        assert s.years == 2
        assert s.level == "intermediate"

    def test_candidate_profile_minimal(self):
        p = CandidateProfile(name="Test User")
        assert p.name == "Test User"
        assert p.skills == []
        assert p.education == []

    def test_candidate_profile_full(self):
        p = CandidateProfile(
            name="Priya Sharma",
            skills=[Skill(name="Python", years=3, level="intermediate")],
            education=[Education(degree="B.Tech", field="CS", year=2020)],
            certifications=["AWS Cloud Practitioner"],
            previous_titles=["Data Analyst"],
        )
        assert len(p.skills) == 1
        assert p.skills[0].name == "Python"
        assert len(p.education) == 1
        assert p.certifications[0] == "AWS Cloud Practitioner"

    def test_role_profile_minimal(self):
        r = RoleProfile(role_title="ML Engineer")
        assert r.role_title == "ML Engineer"
        assert r.domain == "technical"
        assert r.seniority == "mid"

    def test_role_profile_full(self):
        r = RoleProfile(
            role_title="ML Engineer",
            domain="technical",
            required_skills=["Python", "PyTorch"],
            preferred_skills=["Kubernetes"],
            seniority="mid",
            certifications_required=[],
        )
        assert "Python" in r.required_skills
        assert "Kubernetes" in r.preferred_skills


# ---------------------------------------------------------------------------
# LLM-dependent parser tests
# ---------------------------------------------------------------------------

@pytest.mark.llm
class TestResumeParser:
    """Tests that call the LLM-based resume parser (requires Ollama)."""

    def test_parse_sample_resume(self):
        from pathlib import Path
        from app.parser.resume_parser import parse_resume

        sample = Path(__file__).resolve().parents[1] / "data" / "sample_resume.txt"
        if not sample.exists():
            pytest.skip("sample_resume.txt not found")

        text = sample.read_text(encoding="utf-8")
        profile = parse_resume(text)

        assert isinstance(profile, CandidateProfile)
        assert profile.name  # should have a name
        assert len(profile.skills) > 0  # should extract some skills
        # Check that Python was extracted
        skill_names = [s.name.lower() for s in profile.skills]
        assert any("python" in n for n in skill_names), \
            f"Expected 'Python' in skills, got: {skill_names}"


@pytest.mark.llm
class TestJDParser:
    """Tests that call the LLM-based JD parser (requires Ollama)."""

    def test_parse_sample_jd(self):
        from pathlib import Path
        from app.parser.jd_parser import parse_jd

        sample = Path(__file__).resolve().parents[1] / "data" / "sample_jd.txt"
        if not sample.exists():
            pytest.skip("sample_jd.txt not found")

        text = sample.read_text(encoding="utf-8")
        role = parse_jd(text)

        assert isinstance(role, RoleProfile)
        assert role.role_title  # should have a title
        assert len(role.required_skills) > 0  # should extract required skills

        required_lower = [s.lower() for s in role.required_skills]
        assert any("python" in s for s in required_lower), \
            f"Expected 'Python' in required skills, got: {required_lower}"

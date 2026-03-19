"""
Tests for the text extractor module.
These tests do NOT require an LLM — they run purely on file parsing logic.
"""

import pytest
from app.parser.extractor import extract_text


class TestExtractText:
    """Tests for extract_text dispatcher."""

    def test_txt_file(self):
        """Plain text files are simply decoded."""
        content = b"Hello, I am a resume.\nSkills: Python, SQL"
        result = extract_text("resume.txt", content)
        assert "Hello, I am a resume." in result
        assert "Python" in result

    def test_txt_with_unicode(self):
        """UTF-8 text with special characters is handled."""
        content = "Résumé — François Müller".encode("utf-8")
        result = extract_text("resume.txt", content)
        assert "François" in result

    def test_md_extension(self):
        """Markdown files are treated as plain text."""
        content = b"# Skills\n- Python\n- Docker"
        result = extract_text("notes.md", content)
        assert "Python" in result

    def test_unsupported_extension(self):
        """Unsupported file types raise ValueError."""
        with pytest.raises(ValueError, match="Unsupported file type"):
            extract_text("image.png", b"not a document")

    def test_empty_txt(self):
        """Empty text files return empty string."""
        result = extract_text("empty.txt", b"")
        assert result == ""


class TestExtractFromSampleData:
    """Tests using the sample data files."""

    def test_sample_resume(self):
        """Verify sample_resume.txt can be read and contains expected content."""
        from pathlib import Path
        sample = Path(__file__).resolve().parents[1] / "data" / "sample_resume.txt"
        if not sample.exists():
            pytest.skip("sample_resume.txt not found")

        text = extract_text("sample_resume.txt", sample.read_bytes())
        assert "PRIYA SHARMA" in text
        assert "Python" in text
        assert "Machine Learning" in text.lower() or "ML" in text

    def test_sample_jd(self):
        """Verify sample_jd.txt can be read and contains expected content."""
        from pathlib import Path
        sample = Path(__file__).resolve().parents[1] / "data" / "sample_jd.txt"
        if not sample.exists():
            pytest.skip("sample_jd.txt not found")

        text = extract_text("sample_jd.txt", sample.read_bytes())
        assert "ML ENGINEER" in text
        assert "PyTorch" in text

"""
Skill Normaliser — maps raw skill names to canonical O*NET taxonomy
using sentence-transformer embeddings and cosine similarity.
"""

import os
import csv
from typing import List, Dict, Optional
from pathlib import Path

import numpy as np

# Lazy-loaded globals
_model = None
_canonical_skills: Optional[List[Dict[str, str]]] = None
_canonical_names: Optional[List[str]] = None
_canonical_embeddings = None

ONET_SKILLS_PATH = os.getenv(
    "ONET_DATA_PATH",
    str(Path(__file__).resolve().parents[2] / "data" / "onet"),
)
DEFAULT_THRESHOLD = 0.80


def _load_model():
    """Lazy-load the sentence-transformer model."""
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer("all-MiniLM-L6-v2")
    return _model


def _load_canonical_skills():
    """Load canonical skill list from O*NET CSV and pre-compute embeddings."""
    global _canonical_skills, _canonical_names, _canonical_embeddings

    if _canonical_skills is not None:
        return

    skills_file = Path(ONET_SKILLS_PATH) / "skills.csv"
    if not skills_file.exists():
        raise FileNotFoundError(
            f"O*NET skills file not found at {skills_file}. "
            "Please ensure data/onet/skills.csv exists."
        )

    _canonical_skills = []
    with open(skills_file, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            _canonical_skills.append(row)

    _canonical_names = [s["skill_name"] for s in _canonical_skills]

    model = _load_model()
    _canonical_embeddings = model.encode(_canonical_names, convert_to_numpy=True)


def normalise(raw_skill: str, threshold: float = DEFAULT_THRESHOLD) -> Dict[str, object]:
    """
    Map a single raw skill name to the closest canonical O*NET skill.

    Args:
        raw_skill: The original skill name from a document.
        threshold: Minimum cosine similarity to accept a match.

    Returns:
        Dict with keys: raw, canonical, confidence, domain, category.
        If no match exceeds the threshold, canonical = raw and confidence = 0.0.
    """
    _load_canonical_skills()
    model = _load_model()

    raw_emb = model.encode([raw_skill], convert_to_numpy=True)

    # Cosine similarity = dot product (vectors are already L2-normalised by the model)
    similarities = np.dot(_canonical_embeddings, raw_emb.T).flatten()
    best_idx = int(np.argmax(similarities))
    best_score = float(similarities[best_idx])

    if best_score >= threshold:
        matched = _canonical_skills[best_idx]
        return {
            "raw": raw_skill,
            "canonical": matched["skill_name"],
            "confidence": round(best_score, 3),
            "domain": matched.get("domain", ""),
            "category": matched.get("category", ""),
            "importance": float(matched.get("importance_score", 0.0)),
        }

    return {
        "raw": raw_skill,
        "canonical": raw_skill,
        "confidence": 0.0,
        "domain": "",
        "category": "",
    }


def normalise_many(
    raw_skills: List[str],
    threshold: float = DEFAULT_THRESHOLD,
) -> List[Dict[str, object]]:
    """
    Normalise a list of raw skill names in batch.

    Args:
        raw_skills: List of raw skill strings.
        threshold: Minimum cosine similarity to accept a match.

    Returns:
        List of normalised skill dicts.
    """
    _load_canonical_skills()
    model = _load_model()

    if not raw_skills:
        return []

    raw_embs = model.encode(raw_skills, convert_to_numpy=True)
    similarities = np.dot(raw_embs, _canonical_embeddings.T)  # (N, M)

    results = []
    for i, raw_skill in enumerate(raw_skills):
        best_idx = int(np.argmax(similarities[i]))
        best_score = float(similarities[i][best_idx])

        if best_score >= threshold:
            matched = _canonical_skills[best_idx]
            results.append({
                "raw": raw_skill,
                "canonical": matched["skill_name"],
                "confidence": round(best_score, 3),
                "domain": matched.get("domain", ""),
                "category": matched.get("category", ""),
                "importance": float(matched.get("importance_score", 0.0)),
            })
        else:
            results.append({
                "raw": raw_skill,
                "canonical": raw_skill,
                "confidence": 0.0,
                "domain": "",
                "category": "",
                "importance": 0.0,
            })

    return results


def normalise_candidate_skills(
    skills: List[Dict],
    threshold: float = DEFAULT_THRESHOLD,
) -> List[Dict]:
    """
    Normalise skills from a CandidateProfile dict.
    Adds 'canonical', 'confidence', 'domain', 'category' fields to each skill.
    """
    raw_names = [s.get("name", "") for s in skills]
    mapped = normalise_many(raw_names, threshold)

    enriched = []
    for skill, norm in zip(skills, mapped):
        enriched.append({
            **skill,
            "canonical": norm["canonical"],
            "confidence": norm["confidence"],
            "domain": norm["domain"],
            "category": norm["category"],
            "importance": norm.get("importance", 0.0),
        })
    return enriched

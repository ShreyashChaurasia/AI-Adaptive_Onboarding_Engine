"""
RAG (Retrieval-Augmented Generation) — vector-search the course catalog
and inject relevant modules as LLM context.

Uses FAISS for fast similarity search over catalog module embeddings.
"""

import os
from typing import List, Optional, Tuple
from pathlib import Path

import numpy as np

from app.path_planner.schemas import CatalogModule, PathStep
from app.path_planner.path_planner import load_catalog
from app.normaliser.skill_normaliser import _load_model


# ---------------------------------------------------------------------------
# Catalog index (lazy-loaded)
# ---------------------------------------------------------------------------

_faiss_index = None
_catalog_texts: Optional[List[str]] = None
_catalog_modules: Optional[List[CatalogModule]] = None


def _module_text(module: CatalogModule) -> str:
    """Build a descriptive text for embedding a catalog module."""
    prereqs = ", ".join(module.prerequisites) if module.prerequisites else "none"
    return (
        f"{module.skill}: {module.title}. "
        f"Level: {module.level}. Duration: {module.duration_hours}h. "
        f"Domain: {module.domain}. Prerequisites: {prereqs}."
    )


def build_catalog_index(
    catalog: Optional[List[CatalogModule]] = None,
) -> None:
    """
    Embed all catalog modules and build a FAISS index for fast retrieval.

    Args:
        catalog: List of CatalogModule. If None, loads from disk.
    """
    global _faiss_index, _catalog_texts, _catalog_modules

    import faiss

    if catalog is None:
        catalog = load_catalog()

    _catalog_modules = catalog
    _catalog_texts = [_module_text(m) for m in catalog]

    model = _load_model()
    embeddings = model.encode(_catalog_texts, convert_to_numpy=True).astype("float32")

    # Normalise for cosine similarity (inner product on unit vectors)
    faiss.normalize_L2(embeddings)

    dim = embeddings.shape[1]
    _faiss_index = faiss.IndexFlatIP(dim)  # inner product = cosine on normalised vecs
    _faiss_index.add(embeddings)


def retrieve_modules(
    query_skill: str,
    top_k: int = 3,
) -> List[Tuple[CatalogModule, float]]:
    """
    Retrieve the top-k most relevant catalog modules for a given skill.

    Args:
        query_skill: Skill name to search for.
        top_k: Number of results to return.

    Returns:
        List of (CatalogModule, similarity_score) tuples, sorted descending.
    """
    global _faiss_index, _catalog_modules

    import faiss

    if _faiss_index is None:
        build_catalog_index()

    model = _load_model()
    query_emb = model.encode([query_skill], convert_to_numpy=True).astype("float32")
    faiss.normalize_L2(query_emb)

    scores, indices = _faiss_index.search(query_emb, top_k)

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx < 0:
            continue  # FAISS returns -1 for missing results
        results.append((_catalog_modules[int(idx)], float(score)))

    return results


def build_catalog_context(
    path_steps: List[PathStep],
    top_k: int = 3,
) -> str:
    """
    Build a formatted catalog context string for the LLM prompt.

    For each step in the learning path, retrieves the top-k matching
    catalog modules and formats them as structured text.

    Args:
        path_steps: Ordered learning path steps.
        top_k: Number of catalog modules to retrieve per step.

    Returns:
        Formatted string suitable for injection into an LLM system prompt.
    """
    if _faiss_index is None:
        build_catalog_index()

    seen_ids: set = set()
    context_parts: List[str] = []

    for step in path_steps:
        results = retrieve_modules(step.skill, top_k=top_k)
        for module, score in results:
            if module.id in seen_ids:
                continue
            seen_ids.add(module.id)
            prereqs = ", ".join(module.prerequisites) if module.prerequisites else "none"
            context_parts.append(
                f"- [{module.id}] {module.title}\n"
                f"  Skill: {module.skill} | Level: {module.level} | "
                f"Duration: {module.duration_hours}h | Domain: {module.domain}\n"
                f"  Prerequisites: {prereqs}"
            )

    return "\n".join(context_parts)

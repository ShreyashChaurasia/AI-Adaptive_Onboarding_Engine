"""
Skill Gap Detector — embedding-based gap detection + priority ranker.

Compares candidate skills against role requirements using cosine similarity
and produces a ranked list of skill gaps.
"""

from typing import List, Dict, Optional
import numpy as np

from app.gap_engine.schemas import SkillGap, SkillMatch, GapAnalysisResult
from app.parser.schemas import CandidateProfile, RoleProfile
from app.normaliser.skill_normaliser import normalise_many, _load_model


# ---------------------------------------------------------------------------
# Core gap detection
# ---------------------------------------------------------------------------

def detect_gaps(
    candidate_skills: List[str],
    required_skills: List[str],
    preferred_skills: Optional[List[str]] = None,
    threshold: float = 0.75,
) -> Dict[str, list]:
    """
    Compare candidate skills against role skills using embedding similarity.

    Args:
        candidate_skills: List of candidate skill names (normalised).
        required_skills: List of required role skill names.
        preferred_skills: List of preferred/nice-to-have skills.
        threshold: Minimum similarity to consider a skill "covered".

    Returns:
        Dict with "gaps" (list of SkillGap) and "matches" (list of SkillMatch).
    """
    preferred_skills = preferred_skills or []
    model = _load_model()

    if not candidate_skills:
        # Candidate has no skills — everything is a gap
        gaps = []
        for skill in required_skills:
            gaps.append(SkillGap(
                skill=skill, max_similarity=0.0, gap_score=1.0,
                is_required=True, priority_score=0.0,
            ))
        for skill in preferred_skills:
            gaps.append(SkillGap(
                skill=skill, max_similarity=0.0, gap_score=1.0,
                is_required=False, priority_score=0.0,
            ))
        return {"gaps": gaps, "matches": []}

    # Encode all skills
    c_embs = model.encode(candidate_skills, convert_to_numpy=True)

    gaps: List[SkillGap] = []
    matches: List[SkillMatch] = []

    def _check_skills(role_skills: List[str], is_required: bool):
        if not role_skills:
            return
        r_embs = model.encode(role_skills, convert_to_numpy=True)
        # Similarity matrix: (num_role_skills, num_candidate_skills)
        sim_matrix = np.dot(r_embs, c_embs.T)

        for i, role_skill in enumerate(role_skills):
            best_idx = int(np.argmax(sim_matrix[i]))
            best_score = float(sim_matrix[i][best_idx])

            if best_score >= threshold:
                matches.append(SkillMatch(
                    role_skill=role_skill,
                    candidate_skill=candidate_skills[best_idx],
                    similarity=round(best_score, 3),
                    is_required=is_required,
                ))
            else:
                gaps.append(SkillGap(
                    skill=role_skill,
                    closest_candidate_skill=candidate_skills[best_idx],
                    max_similarity=round(best_score, 3),
                    gap_score=round(1.0 - best_score, 3),
                    is_required=is_required,
                    priority_score=0.0,  # set by ranker
                ))

    _check_skills(required_skills, is_required=True)
    _check_skills(preferred_skills, is_required=False)

    return {"gaps": gaps, "matches": matches}


# ---------------------------------------------------------------------------
# Priority ranker
# ---------------------------------------------------------------------------

def rank_gaps(
    gaps: List[SkillGap],
    prereq_depths: Optional[Dict[str, int]] = None,
) -> List[SkillGap]:
    """
    Rank gaps using a 3-factor priority formula:

        priority = (required_weight * 0.5) + (gap_severity * 0.3) + (prereq_depth * 0.2)

    Args:
        gaps: List of detected SkillGap objects.
        prereq_depths: Optional dict mapping skill name → prerequisite depth
                       (from Phase 3 skill graph). Defaults to 0 if not provided.

    Returns:
        Gaps sorted by priority_score descending.
    """
    prereq_depths = prereq_depths or {}

    # Find max prereq depth for normalisation
    max_depth = max(prereq_depths.values()) if prereq_depths else 1

    ranked = []
    for gap in gaps:
        required_weight = 1.0 if gap.is_required else 0.5
        gap_severity = gap.gap_score  # already 0–1
        depth = prereq_depths.get(gap.skill, 0)
        normalised_depth = depth / max_depth if max_depth > 0 else 0.0

        priority = (
            (required_weight * 0.5)
            + (gap_severity * 0.3)
            + (normalised_depth * 0.2)
        )

        gap.priority_score = round(priority, 3)
        ranked.append(gap)

    ranked.sort(key=lambda g: g.priority_score, reverse=True)
    return ranked


# ---------------------------------------------------------------------------
# Full pipeline
# ---------------------------------------------------------------------------

def run_gap_analysis(
    candidate_profile: CandidateProfile,
    role_profile: RoleProfile,
    threshold: float = 0.75,
    prereq_depths: Optional[Dict[str, int]] = None,
) -> GapAnalysisResult:
    """
    Run the complete gap analysis pipeline:
    1. Normalise candidate skills
    2. Detect gaps via embedding similarity
    3. Rank gaps by priority
    4. Compute coverage metrics

    Args:
        candidate_profile: Parsed candidate data.
        role_profile: Parsed role requirements.
        threshold: Similarity threshold for gap detection.
        prereq_depths: Optional prerequisite depth map from Phase 3.

    Returns:
        GapAnalysisResult with matched skills, ranked gaps, and coverage %.
    """
    # Extract candidate skill names
    candidate_skill_names = [s.name for s in candidate_profile.skills]

    # Normalise candidate skills to canonical names
    normalised = normalise_many(candidate_skill_names)
    canonical_candidate = [n["canonical"] for n in normalised]

    # Also normalise role skills
    all_required = role_profile.required_skills
    all_preferred = role_profile.preferred_skills
    norm_required = normalise_many(all_required)
    norm_preferred = normalise_many(all_preferred)
    canonical_required = [n["canonical"] for n in norm_required]
    canonical_preferred = [n["canonical"] for n in norm_preferred]

    # Detect gaps
    result = detect_gaps(
        candidate_skills=canonical_candidate,
        required_skills=canonical_required,
        preferred_skills=canonical_preferred,
        threshold=threshold,
    )

    # Rank gaps
    ranked_gaps = rank_gaps(result["gaps"], prereq_depths)

    # Coverage: how many required skills are matched
    required_matched = sum(
        1 for m in result["matches"]
        if m.role_skill in canonical_required
    )
    total_required = len(canonical_required)
    coverage = (required_matched / total_required * 100) if total_required > 0 else 100.0

    return GapAnalysisResult(
        candidate_name=candidate_profile.name,
        role_title=role_profile.role_title,
        domain=role_profile.domain,
        matched_skills=result["matches"],
        gaps=ranked_gaps,
        coverage_pct=round(coverage, 1),
        total_required=total_required,
        total_gaps=len(ranked_gaps),
    )

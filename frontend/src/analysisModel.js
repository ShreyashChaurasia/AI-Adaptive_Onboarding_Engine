const DOMAIN_META = {
  technical: {
    label: 'Technical',
    badgeClass: 'badge-blue',
    subtleClass: 'bg-blue-50 text-blue-700',
  },
  operational: {
    label: 'Operational',
    badgeClass: 'badge-orange',
    subtleClass: 'bg-amber-50 text-amber-700',
  },
  desk_admin: {
    label: 'Desk / Admin',
    badgeClass: 'badge-gray',
    subtleClass: 'bg-slate-100 text-slate-700',
  },
};

export function getDomainMeta(domain) {
  return DOMAIN_META[domain] || {
    label: formatDomainLabel(domain),
    badgeClass: 'badge-gray',
    subtleClass: 'bg-gray-100 text-gray-700',
  };
}

export function formatDomainLabel(domain) {
  if (!domain) return 'Unknown';
  return domain
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' / ');
}

export function getSeverityMeta(gapScore = 0) {
  if (gapScore >= 0.7) {
    return { label: 'Critical', toneClass: 'severity-critical', badgeClass: 'badge-red' };
  }
  if (gapScore >= 0.4) {
    return { label: 'Moderate', toneClass: 'severity-moderate', badgeClass: 'badge-orange' };
  }
  return { label: 'Low', toneClass: 'severity-low', badgeClass: 'badge-green' };
}

export function buildComparisonRows(data) {
  const matchedSkills = data?.matched_skills || [];
  const gaps = data?.gaps || [];

  const gapRows = gaps.map((gap) => ({
    key: `gap-${gap.skill}`,
    roleSkill: gap.skill,
    candidateSignal: gap.closest_candidate_skill
      ? `${gap.closest_candidate_skill} (${Math.round((gap.max_similarity || 0) * 100)}% similarity)`
      : 'No close match found',
    requirement: gap.is_required ? 'Required' : 'Preferred',
    status: 'gap',
    gapScore: gap.gap_score || 0,
    priorityScore: gap.priority_score || 0,
  }));

  const matchRows = matchedSkills.map((match) => ({
    key: `match-${match.role_skill}-${match.candidate_skill}`,
    roleSkill: match.role_skill,
    candidateSignal: `${match.candidate_skill} (${Math.round((match.similarity || 0) * 100)}% similarity)`,
    requirement: match.is_required ? 'Required' : 'Preferred',
    status: 'covered',
    similarity: match.similarity || 0,
  }));

  const requirementRank = (row) => (row.requirement === 'Required' ? 0 : 1);
  const statusRank = (row) => (row.status === 'gap' ? 0 : 1);
  const scoreRank = (row) => (row.status === 'gap' ? -(row.priorityScore || row.gapScore || 0) : -(row.similarity || 0));

  return [...gapRows, ...matchRows].sort((a, b) => {
    return (
      requirementRank(a) - requirementRank(b)
      || statusRank(a) - statusRank(b)
      || scoreRank(a) - scoreRank(b)
      || a.roleSkill.localeCompare(b.roleSkill)
    );
  });
}

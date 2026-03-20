export default function GapAnalysis({ data }) {
  if (!data) return null

  const { gap_analysis, candidate_profile, role_profile } = data
  const { matched_skills = [], gaps = [], coverage_pct = 0, total_required = 0, total_gaps = 0 } = gap_analysis || {}

  const getSeverity = (gap) => {
    if (gap.priority_score >= 0.7) return { label: 'Critical', className: 'severity-critical' }
    if (gap.priority_score >= 0.5) return { label: 'Moderate', className: 'severity-moderate' }
    return { label: 'Low Gap', className: 'severity-low' }
  }

  return (
    <div>
      <header className="page-header">
        <div className="phase-label">Phase 5.2</div>
        <h1>Gap Analysis</h1>
        <p className="subtitle">
          Comparison of {candidate_profile?.name || 'Candidate'}'s skills against{' '}
          {role_profile?.role_title || 'target role'} requirements via neural cross-referencing.
        </p>
      </header>

      {/* Stats bar */}
      <div className="flex gap-6 mb-6" style={{ flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: 140, textAlign: 'center' }}>
          <p className="text-xs text-muted uppercase tracking-wide font-bold mb-1">Coverage</p>
          <p className="font-headline font-extrabold text-secondary" style={{ fontSize: '2rem' }}>
            {coverage_pct}%
          </p>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 140, textAlign: 'center' }}>
          <p className="text-xs text-muted uppercase tracking-wide font-bold mb-1">Matched</p>
          <p className="font-headline font-extrabold text-success" style={{ fontSize: '2rem' }}>
            {matched_skills.length}
          </p>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 140, textAlign: 'center' }}>
          <p className="text-xs text-muted uppercase tracking-wide font-bold mb-1">Gaps Found</p>
          <p className="font-headline font-extrabold text-error" style={{ fontSize: '2rem' }}>
            {total_gaps}
          </p>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 140, textAlign: 'center' }}>
          <p className="text-xs text-muted uppercase tracking-wide font-bold mb-1">Required Skills</p>
          <p className="font-headline font-extrabold" style={{ fontSize: '2rem' }}>
            {total_required}
          </p>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="card" style={{ padding: '0.5rem', overflow: 'hidden' }}>
        {/* Header */}
        <div className="comparison-row comparison-header">
          <div>Skill</div>
          <div>Candidate</div>
          <div>Requirement</div>
          <div style={{ textAlign: 'right' }}>Status</div>
        </div>

        {/* Matched skills */}
        {matched_skills.map((match, i) => (
          <div key={`m-${i}`} className="comparison-row">
            <div>
              <span className="font-headline font-bold">{match.role_skill}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-success" style={{ fontSize: '1rem', fontVariationSettings: "'FILL' 1" }}>
                check_circle
              </span>
              <span className="text-sm">{match.candidate_skill}</span>
            </div>
            <div className="text-sm text-muted">
              Similarity: {(match.similarity * 100).toFixed(0)}%
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="text-xs font-bold severity-low">Matched</span>
            </div>
          </div>
        ))}

        {/* Gaps */}
        {gaps.map((gap, i) => {
          const severity = getSeverity(gap)
          return (
            <div key={`g-${i}`} className="comparison-row" style={{
              background: gap.priority_score >= 0.7 ? 'rgba(186,26,26,0.03)' :
                          gap.priority_score >= 0.5 ? 'rgba(230,81,0,0.03)' : 'transparent'
            }}>
              <div>
                <span className="font-headline font-bold">{gap.skill}</span>
                <div style={{ marginTop: '0.2rem' }}>
                  <span className={`badge ${gap.is_required ? 'badge-required' : 'badge-preferred'}`}>
                    {gap.is_required ? 'Required' : 'Preferred'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-error" style={{ fontSize: '1rem' }}>cancel</span>
                <span className="text-sm text-muted">Not found</span>
              </div>
              <div className="text-sm text-muted">
                Gap score: {(gap.gap_score * 100).toFixed(0)}%
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className={`text-xs font-bold ${severity.className}`}>{severity.label}</span>
                <div className="text-xs text-muted mt-1">
                  Priority: {(gap.priority_score * 100).toFixed(0)}%
                </div>
              </div>
            </div>
          )
        })}

        {matched_skills.length === 0 && gaps.length === 0 && (
          <div className="comparison-row" style={{ justifyContent: 'center', color: 'var(--on-surface-variant)' }}>
            No skills data available.
          </div>
        )}
      </div>
    </div>
  )
}

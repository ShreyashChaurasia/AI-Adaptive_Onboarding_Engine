import { useState } from 'react'

export default function ReasoningPanel({ data }) {
  if (!data) return null

  const { gap_analysis, learning_path = [], candidate_profile, role_profile } = data
  const { gaps = [] } = gap_analysis || {}
  const [expandedIdx, setExpandedIdx] = useState(0)

  // Build reasoning entries from gaps + learning path
  const entries = gaps.map((gap, i) => {
    const pathItem = learning_path.find(p => p.skill.toLowerCase() === gap.skill.toLowerCase())
    return { gap, pathItem, index: i }
  })

  return (
    <div>
      <header className="page-header">
        <div className="phase-label">Phase 5.4</div>
        <h1>Reasoning Panel</h1>
        <p className="subtitle">
          Deep-dive into the AI's decision-making logic for each identified skill gap
          and module recommendation.
        </p>
      </header>

      {entries.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="material-symbols-outlined text-muted" style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}>
            psychology
          </span>
          <h3 className="font-headline font-bold mb-2">No Reasoning Traces</h3>
          <p className="text-muted">No skill gaps were detected.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {entries.map(({ gap, pathItem, index }) => {
            const isExpanded = expandedIdx === index
            const mod = pathItem?.catalog_module

            return (
              <div key={index} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {/* Header — click to expand */}
                <button
                  onClick={() => setExpandedIdx(isExpanded ? -1 : index)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    width: '100%', padding: '1.25rem 1.5rem', background: 'transparent',
                    border: 'none', cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  <div className="flex items-center gap-4">
                    <div style={{
                      width: '2.5rem', height: '2.5rem', borderRadius: 'var(--radius-md)',
                      background: 'var(--secondary-fixed)', display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>
                        psychology
                      </span>
                    </div>
                    <div>
                      <h3 className="font-headline font-bold" style={{ fontSize: '1rem' }}>
                        {mod ? mod.title : gap.skill}
                      </h3>
                      <span className="text-xs text-muted">
                        {mod ? `Module: ${mod.id}` : `Skill: ${gap.skill}`} •
                        Priority: {(gap.priority_score * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-muted" style={{
                    transition: 'transform 0.2s',
                    transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}>
                    expand_more
                  </span>
                </button>

                {/* Expanded content */}
                {isExpanded && (
                  <div style={{ padding: '0 1.5rem 1.5rem', borderTop: '1px solid rgba(0,0,0,0.04)' }}>
                    <div className="grid-2 mt-4">
                      {/* JSON trace */}
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold uppercase tracking-wide text-muted">Trace JSON</span>
                        </div>
                        <div className="code-block">
{JSON.stringify({
  skill: gap.skill,
  analysis: {
    gap_score: gap.gap_score,
    max_similarity: gap.max_similarity,
    is_required: gap.is_required,
    priority_score: gap.priority_score,
  },
  module: mod ? {
    id: mod.id,
    title: mod.title,
    duration_hours: mod.duration_hours,
    level: mod.level,
    prerequisites: mod.prerequisites,
  } : null,
  candidate: candidate_profile?.name,
  role: role_profile?.role_title,
}, null, 2)}
                        </div>
                      </div>

                      {/* Human-readable */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--secondary)' }} />
                            <h5 className="text-xs font-bold uppercase tracking-wide">Why Required</h5>
                          </div>
                          <p className="text-sm text-muted" style={{ lineHeight: 1.7 }}>
                            The role <strong>{role_profile?.role_title || 'target role'}</strong> requires{' '}
                            <strong>{gap.skill}</strong>{gap.is_required ? ' as a mandatory skill' : ' as a preferred skill'}.
                            The candidate's profile shows a gap score of{' '}
                            <strong>{(gap.gap_score * 100).toFixed(0)}%</strong> (max similarity:{' '}
                            {(gap.max_similarity * 100).toFixed(0)}% to any existing skill).
                          </p>
                        </div>

                        {mod && mod.prerequisites && mod.prerequisites.length > 0 && (
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--on-tertiary-container)' }} />
                              <h5 className="text-xs font-bold uppercase tracking-wide">Prerequisites</h5>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {mod.prerequisites.map((prereq, pi) => (
                                <div key={pi} className="flex items-center justify-between" style={{
                                  padding: '0.5rem 0.75rem', background: 'var(--surface-container-low)',
                                  borderRadius: 'var(--radius-md)',
                                }}>
                                  <div className="flex items-center gap-2">
                                    <span className="material-symbols-outlined text-success" style={{ fontSize: '1rem', fontVariationSettings: "'FILL' 1" }}>
                                      check_circle
                                    </span>
                                    <span className="text-xs font-bold">{prereq}</span>
                                  </div>
                                  <span className="text-xs text-muted uppercase font-bold" style={{ letterSpacing: '0.04em' }}>
                                    Tracked
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recommendation */}
                        <div style={{
                          padding: '1rem', background: 'var(--tertiary-container)',
                          borderRadius: 'var(--radius-md)', display: 'flex', gap: '0.75rem',
                        }}>
                          <span className="material-symbols-outlined" style={{ color: 'var(--tertiary-fixed)', fontSize: '1.2rem' }}>
                            lightbulb
                          </span>
                          <div>
                            <h6 className="text-xs font-bold mb-1" style={{ color: 'white' }}>AI Recommendation</h6>
                            <p style={{ fontSize: '0.72rem', color: 'var(--tertiary-fixed-dim)', lineHeight: 1.6 }}>
                              {mod
                                ? `Complete "${mod.title}" (${mod.duration_hours}hrs, ${mod.level}) to address this gap.`
                                : `Study ${gap.skill} through external resources to bridge this competency gap.`
                              }
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

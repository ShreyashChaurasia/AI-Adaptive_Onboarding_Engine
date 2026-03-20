export default function ProcessingView({ stages }) {
  return (
    <div>
      <header className="page-header">
        <div className="phase-label">Phase 5.5</div>
        <h1>Processing Pipeline</h1>
        <p className="subtitle">
          Running multi-layer AI analysis — parsing, normalisation, gap detection, and path planning.
        </p>
      </header>

      <div className="grid-2">
        {/* Pipeline Steps */}
        <div>
          <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary" style={{ fontSize: '1.3rem' }}>hub</span>
                <h3 className="font-headline font-bold" style={{ fontSize: '1.05rem' }}>Core Intelligence Pipeline</h3>
              </div>
              <div className="flex items-center gap-2">
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--secondary-container)', animation: 'pulse-soft 2s infinite' }} />
                <span className="text-xs font-bold uppercase tracking-wide text-muted">Live Processing</span>
              </div>
            </div>

            {/* Steps */}
            <div style={{ position: 'relative', marginLeft: '0.25rem' }}>
              <div style={{
                position: 'absolute', left: '0.9rem', top: 0, bottom: 0,
                width: 2, background: 'var(--outline-variant)', opacity: 0.2
              }} />

              {stages.map((stage, i) => (
                <div key={i} className="pipeline-step">
                  <div className={`dot ${stage.status}`}>
                    <span className="material-symbols-outlined" style={{ fontSize: '0.9rem' }}>
                      {stage.status === 'done' ? 'check_circle' :
                       stage.status === 'active' ? 'sync' : 'pending'}
                    </span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="flex justify-between" style={{ marginBottom: '0.2rem' }}>
                      <h4 className="font-headline font-bold text-sm" style={{
                        color: stage.status === 'active' ? 'var(--secondary)' : 'inherit'
                      }}>
                        {stage.label}
                      </h4>
                      <span className="text-xs font-bold uppercase" style={{
                        color: stage.status === 'done' ? 'var(--on-tertiary-container)' :
                               stage.status === 'active' ? 'var(--secondary)' : 'var(--on-surface-variant)',
                        letterSpacing: '0.04em',
                        animation: stage.status === 'active' ? 'pulse-soft 2s infinite' : 'none'
                      }}>
                        {stage.status === 'done' ? 'Completed' :
                         stage.status === 'active' ? 'Processing...' : 'Waiting'}
                      </span>
                    </div>
                    <p className="text-xs text-muted" style={{ marginBottom: '0.5rem' }}>{stage.detail}</p>
                    <div className="progress-bar">
                      <div
                        className={`fill ${stage.status === 'done' ? 'done' : stage.status === 'active' ? 'active' : ''}`}
                        style={{
                          width: stage.status === 'done' ? '100%' :
                                 stage.status === 'active' ? '68%' : '0%'
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Side panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Metrics */}
          <div className="card card-glass">
            <h4 className="font-headline font-bold text-sm mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>analytics</span>
              Processing Metrics
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                ['Pipeline Stage', `${stages.filter(s => s.status === 'done').length} / ${stages.length}`],
                ['Status', stages.some(s => s.status === 'active') ? 'Running' : stages.every(s => s.status === 'done') ? 'Complete' : 'Initialising'],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-xs text-muted">{label}</span>
                  <span className="text-xs font-bold">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Terminal-style log */}
          <div className="card card-dark" style={{ fontFamily: 'monospace', maxHeight: 350, overflow: 'auto' }}>
            <div className="flex items-center justify-between mb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
              <div className="flex gap-2">
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'rgba(186,26,26,0.4)' }} />
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'rgba(192,193,255,0.4)' }} />
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'rgba(113,248,228,0.4)' }} />
              </div>
              <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' }}>System Log</span>
            </div>
            <div style={{ fontSize: '0.7rem', lineHeight: 1.8, color: 'rgba(255,255,255,0.7)' }}>
              {stages.map((stage, i) => (
                <p key={i}>
                  <span style={{ color: 'var(--tertiary-fixed)' }}>[{String(i + 1).padStart(2, '0')}]</span>{' '}
                  <span style={{ color: 'rgba(255,255,255,0.9)' }}>
                    {stage.status === 'done' ? '✓' : stage.status === 'active' ? '⟳' : '○'}
                  </span>{' '}
                  {stage.label}: {stage.status === 'done' ? 'Complete' : stage.status === 'active' ? stage.detail : 'Queued'}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

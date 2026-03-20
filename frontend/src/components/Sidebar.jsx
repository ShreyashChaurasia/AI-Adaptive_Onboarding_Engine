export default function Sidebar({ currentStep, hasData, onNavigate }) {
  const navItems = [
    { id: 'upload', icon: 'upload_file', label: 'Upload' },
    { id: 'processing', icon: 'sync_alt', label: 'Processing', needsData: false },
    { id: 'gap-analysis', icon: 'compare', label: 'Gap Analysis', needsData: true },
    { id: 'pathway', icon: 'timeline', label: 'Pathway', needsData: true },
    { id: 'reasoning', icon: 'terminal', label: 'Reasoning', needsData: true },
  ]

  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <h1>Onboarding Engine</h1>
        <div className="badge">AI-Powered Analysis</div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => {
          const isDisabled = item.needsData && !hasData
          const isActive = currentStep === item.id

          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => !isDisabled && onNavigate(item.id)}
              style={{
                opacity: isDisabled ? 0.4 : 1,
                cursor: isDisabled ? 'not-allowed' : 'pointer',
              }}
              disabled={isDisabled}
            >
              <span
                className="material-symbols-outlined"
                style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <button
        className="btn btn-primary btn-wide"
        style={{ marginTop: 'auto' }}
        disabled={!hasData}
        onClick={() => {
          if (hasData) {
            alert('Export feature coming soon!')
          }
        }}
      >
        Export Report
      </button>
    </aside>
  )
}

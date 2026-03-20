import { useState, useRef } from 'react'

export default function UploadPanel({ onAnalyze, error }) {
  const [resumeFile, setResumeFile] = useState(null)
  const [jdText, setJdText] = useState('')
  const [jdFile, setJdFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef()

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) setResumeFile(file)
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (file) setResumeFile(file)
  }

  const handleJdFileSelect = (e) => {
    const file = e.target.files[0]
    if (file) setJdFile(file)
  }

  const canSubmit = resumeFile && (jdText.trim() || jdFile)

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) return
    setIsSubmitting(true)
    try {
      await onAnalyze(resumeFile, jdText, jdFile)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <header className="page-header">
        <div className="phase-label">Phase 5.1</div>
        <h1>Talent Alignment</h1>
        <p className="subtitle">
          Upload a candidate's resume and a target job description to generate a
          personalised skill gap analysis and learning pathway.
        </p>
      </header>

      {error && (
        <div className="error-banner mb-6">
          <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>error</span>
          {error}
        </div>
      )}

      <div className="grid-2">
        {/* Resume Upload */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 className="font-headline font-bold" style={{ fontSize: '1.05rem' }}>Candidate Resume</h3>
            <span className="badge badge-required">Required</span>
          </div>

          <div
            className={`upload-zone ${dragging ? 'drag-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="icon-circle">
              <span className="material-symbols-outlined">upload_file</span>
            </div>
            <h4>Drop PDF, DOCX, or TXT here</h4>
            <p className="hint">Or click to browse files</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.text,.md"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
          </div>

          {resumeFile && (
            <div className="file-chip">
              <div className="name">
                <span className="material-symbols-outlined" style={{ fontSize: '1.1rem', color: 'var(--secondary-container)' }}>
                  description
                </span>
                {resumeFile.name}
              </div>
              <button className="remove" onClick={() => setResumeFile(null)}>
                <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>close</span>
              </button>
            </div>
          )}
        </div>

        {/* JD Input */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card">
            <h3 className="font-headline font-bold mb-4" style={{ fontSize: '1.05rem' }}>Target Job Description</h3>

            <div style={{ marginBottom: '0.75rem' }}>
              <label className="text-xs font-bold uppercase tracking-wide text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>
                Paste JD Text
              </label>
              <textarea
                className="textarea"
                placeholder="Paste the job description here for AI gap analysis..."
                value={jdText}
                onChange={(e) => { setJdText(e.target.value); setJdFile(null) }}
              />
            </div>

            <div style={{ textAlign: 'center', padding: '0.5rem 0', fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>
              — or upload a file —
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <label className="btn btn-outline" style={{ cursor: 'pointer', fontSize: '0.7rem' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>attach_file</span>
                Upload JD File
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.text,.md"
                  onChange={handleJdFileSelect}
                  style={{ display: 'none' }}
                />
              </label>
              {jdFile && <span className="text-xs">{jdFile.name}</span>}
            </div>

            <div className="info-panel mt-4">
              <span className="material-symbols-outlined">info</span>
              <p>AI will extract core competencies and benchmark them against the candidate's skills.</p>
            </div>
          </div>

          {/* Action Card */}
          <div className="card card-glass" style={{ textAlign: 'center' }}>
            <div className="flex items-center gap-4 mb-4" style={{ justifyContent: 'center' }}>
              <div style={{
                width: '2.5rem', height: '2.5rem', background: 'var(--tertiary-fixed)',
                borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>auto_awesome</span>
              </div>
              <div style={{ textAlign: 'left' }}>
                <p className="text-xs font-bold">Ready for Analysis</p>
                <p className="text-xs text-muted">
                  {resumeFile ? '1 Resume' : 'No resume'} • {jdText.trim() || jdFile ? '1 JD' : 'No JD'}
                </p>
              </div>
            </div>

            <button
              className={`btn btn-primary btn-wide btn-lg`}
              onClick={handleSubmit}
              disabled={!canSubmit || isSubmitting}
              style={{ opacity: canSubmit && !isSubmitting ? 1 : 0.5 }}
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin" style={{ fontSize: '1.1rem' }}>sync</span>
                  Analyzing...
                </>
              ) : (
                <>
                  Analyze Gaps
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>arrow_forward</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

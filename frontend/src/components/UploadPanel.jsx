import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  FileText,
  X,
  Sparkles,
  FileUp,
  ClipboardPaste,
  CheckCircle2,
  AlertCircle,
  Database,
  Layers3,
  Clock3,
} from 'lucide-react';
import { getDomainMeta } from '../analysisModel';

export default function UploadPanel({
  onStartAnalysis,
  resumeFile,
  jdFile,
  setResumeFile,
  setJdFile,
  catalogSummary,
  catalogError,
}) {
  const [jdText, setJdText] = useState('');
  const [dragActiveResume, setDragActiveResume] = useState(false);
  const [dragActiveJd, setDragActiveJd] = useState(false);
  const resumeInputRef = useRef(null);
  const jdInputRef = useRef(null);

  const handleResumeDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragActiveResume(false);
      const file = e.dataTransfer.files[0];
      if (file) setResumeFile(file);
    },
    [setResumeFile]
  );

  const handleJdDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragActiveJd(false);
      const file = e.dataTransfer.files[0];
      if (file) setJdFile(file);
    },
    [setJdFile]
  );

  const handleSubmit = () => {
    if (!resumeFile) return;

    // If no JD file but text was pasted, create a text file from it
    let jd = jdFile;
    if (!jd && jdText.trim()) {
      jd = new File([jdText], 'job_description.txt', { type: 'text/plain' });
    }
    if (!jd) return;

    onStartAnalysis(resumeFile, jd);
  };

  const isReady = resumeFile && (jdFile || jdText.trim().length > 20);

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      {/* ---- Page Header ---- */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Talent Alignment</h2>
        <p className="text-gray-500 text-sm max-w-xl">
          Upload the candidate's resume and the target job description to begin
          AI-powered skill gap analysis and adaptive pathway generation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-8">
        <div className="card-sm lg:col-span-2">
          <div className="flex items-center gap-2 mb-2">
            <Database size={16} className="text-brand-600" />
            <p className="font-semibold text-sm text-gray-900">Live Catalog Snapshot</p>
          </div>
          {catalogSummary ? (
            <>
              <p className="text-sm text-gray-600">
                The UI is synced to the current course dataset in this branch.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {catalogSummary.domains?.map((entry) => {
                  const meta = getDomainMeta(entry.domain);
                  return (
                    <span key={entry.domain} className={meta.badgeClass}>
                      {meta.label}: {entry.modules}
                    </span>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-500">
              {catalogError || 'Loading the latest catalog summary from the API...'}
            </p>
          )}
        </div>

        <div className="card-sm">
          <div className="flex items-center gap-2 mb-2">
            <Layers3 size={16} className="text-accent-teal" />
            <p className="font-semibold text-sm text-gray-900">Modules</p>
          </div>
          <p className="text-2xl font-extrabold text-gray-900">
            {catalogSummary?.total_modules ?? '--'}
          </p>
          <p className="text-xs text-gray-500 mt-1">Available for pathway mapping</p>
        </div>

        <div className="card-sm">
          <div className="flex items-center gap-2 mb-2">
            <Clock3 size={16} className="text-brand-600" />
            <p className="font-semibold text-sm text-gray-900">Catalog Hours</p>
          </div>
          <p className="text-2xl font-extrabold text-gray-900">
            {catalogSummary?.total_hours ? `${catalogSummary.total_hours}h` : '--'}
          </p>
          <p className="text-xs text-gray-500 mt-1">Across all current training tracks</p>
        </div>
      </div>

      {/* ---- Upload Progress ---- */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Upload Progress
          </span>
          <span className="text-sm font-bold text-gray-900">
            {resumeFile && (jdFile || jdText.trim()) ? '100%' : resumeFile || jdFile || jdText.trim() ? '50%' : '0%'}
          </span>
        </div>
        <p className="text-xs text-gray-400">
          Stage: {!resumeFile ? 'Awaiting Resume' : !(jdFile || jdText.trim()) ? 'Awaiting Job Description' : 'Ready to Analyze'}
        </p>
      </div>
      <div className="w-full h-1.5 bg-gray-100 rounded-full mb-10 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-brand-500 to-accent-teal rounded-full"
          initial={{ width: '0%' }}
          animate={{
            width: resumeFile && (jdFile || jdText.trim()) ? '100%' : resumeFile || jdFile || jdText.trim() ? '50%' : '0%'
          }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>

      {/* ---- Two Columns ---- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        {/* ---- Resume Upload ---- */}
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <div className="w-1 h-5 bg-brand-500 rounded-full" />
              Candidate Resumes
            </h3>
            <span className="badge-red">Required</span>
          </div>

          <div
            className={`drop-zone ${dragActiveResume ? 'active' : ''} ${resumeFile ? 'has-file' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragActiveResume(true); }}
            onDragLeave={() => setDragActiveResume(false)}
            onDrop={handleResumeDrop}
            onClick={() => resumeInputRef.current?.click()}
          >
            <input
              ref={resumeInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.txt"
              className="hidden"
              onChange={(e) => e.target.files[0] && setResumeFile(e.target.files[0])}
            />

            <AnimatePresence mode="wait">
              {resumeFile ? (
                <motion.div
                  key="file"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex flex-col items-center gap-3"
                >
                  <CheckCircle2 size={40} className="text-emerald-500" />
                  <p className="font-semibold text-gray-900">{resumeFile.name}</p>
                  <p className="text-xs text-gray-400">
                    {(resumeFile.size / 1024).toFixed(1)} KB
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setResumeFile(null);
                    }}
                    className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1 mt-1"
                  >
                    <X size={12} /> Remove
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center">
                    <FileUp size={24} className="text-gray-400" />
                  </div>
                  <p className="font-semibold text-gray-700">Drop PDF or DOCX here</p>
                  <p className="text-xs text-gray-400">
                    Maximum file size 10MB. Multiple files supported.
                  </p>
                  <button
                    className="btn-secondary mt-2 text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      resumeInputRef.current?.click();
                    }}
                  >
                    <Upload size={14} />
                    Browse Files
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* ---- Job Description ---- */}
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <div className="w-1 h-5 bg-accent-teal rounded-full" />
              Target Benchmarks
            </h3>
            <span className="badge-blue">Required</span>
          </div>

          {/* Tab: Upload or Paste */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg mb-4">
            <button
              className={`flex-1 py-2 px-3 rounded-md text-xs font-medium transition-colors ${
                !jdFile ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'
              }`}
              onClick={() => { setJdFile(null); }}
            >
              <ClipboardPaste size={12} className="inline mr-1.5" />
              Paste JD
            </button>
            <button
              className={`flex-1 py-2 px-3 rounded-md text-xs font-medium transition-colors ${
                jdFile ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'
              }`}
              onClick={() => jdInputRef.current?.click()}
            >
              <FileText size={12} className="inline mr-1.5" />
              Upload File
            </button>
          </div>

          <input
            ref={jdInputRef}
            type="file"
            accept=".pdf,.docx,.doc,.txt"
            className="hidden"
            onChange={(e) => e.target.files[0] && setJdFile(e.target.files[0])}
          />

          {jdFile ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="drop-zone has-file"
            >
              <div className="flex flex-col items-center gap-3">
                <CheckCircle2 size={40} className="text-emerald-500" />
                <p className="font-semibold text-gray-900">{jdFile.name}</p>
                <p className="text-xs text-gray-400">
                  {(jdFile.size / 1024).toFixed(1)} KB
                </p>
                <button
                  onClick={() => setJdFile(null)}
                  className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1 mt-1"
                >
                  <X size={12} /> Remove
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="relative">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
                Job Description
              </label>
              <textarea
                rows={8}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the job description or specific role requirements here for AI gap analysis..."
                className="w-full px-4 py-3 bg-surface-subtle border border-gray-200 rounded-xl
                           text-sm text-gray-700 placeholder:text-gray-400
                           focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400
                           transition-all resize-none"
              />
              <p className="text-[10px] text-gray-400 mt-1.5">
                Include core competencies and required certifications for best results.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ---- Submit ---- */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400 max-w-sm">
          {isReady ? (
            <span className="text-emerald-600 flex items-center gap-1.5">
              <CheckCircle2 size={14} />
              Both inputs provided — ready to begin analysis
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <AlertCircle size={14} />
              Please provide both a resume and job description to proceed
            </span>
          )}
        </p>

        <motion.button
          onClick={handleSubmit}
          disabled={!isReady}
          className="btn-primary text-base px-8 py-3.5"
          whileHover={isReady ? { scale: 1.02 } : {}}
          whileTap={isReady ? { scale: 0.98 } : {}}
        >
          <Sparkles size={18} />
          Begin Analysis
        </motion.button>
      </div>
    </div>
  );
}

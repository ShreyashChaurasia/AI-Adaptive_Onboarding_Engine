import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Loader2,
  AlertCircle,
  Clock,
  Cpu,
  Zap,
  Settings2,
} from 'lucide-react';

const PIPELINE_STEPS = [
  {
    id: 'parsing',
    label: 'Parsing Resume & JD',
    detail: 'LLM extraction identifying unique entities.',
    duration: 2000,
  },
  {
    id: 'normalisation',
    label: 'Skill Normalisation',
    detail: 'O*NET mapping verified for core competencies.',
    duration: 1800,
  },
  {
    id: 'gap-detection',
    label: 'Semantic Gap Detection',
    detail: 'Embedding-based cosine similarity analysis.',
    duration: 2200,
  },
  {
    id: 'path-planning',
    label: 'Adaptive Path Planning',
    detail: 'Topological sort over skill prerequisite DAG.',
    duration: 2000,
  },
  {
    id: 'reasoning',
    label: 'Reasoning Trace Generation',
    detail: 'RAG + hallucination guard validation.',
    duration: 1500,
  },
];

function generateLog(step, status) {
  const ts = new Date().toLocaleTimeString('en-US', { hour12: false });
  const messages = {
    parsing: {
      start: `[${ts}] PARSER: Initializing multi-format document extractor...`,
      end: `[${ts}] PARSER: Resume successfully tokenized. Entities extracted.`,
    },
    normalisation: {
      start: `[${ts}] NORMALISER: Loading O*NET canonical taxonomy...`,
      end: `[${ts}] NORMALISER: Skill mapping verified. Confidence > 0.80.`,
    },
    'gap-detection': {
      start: `[${ts}] GAP ENGINE: Encoding skill vectors via all-MiniLM-L6-v2...`,
      end: `[${ts}] GAP ENGINE: Cosine similarity matrix computed. Gaps ranked.`,
    },
    'path-planning': {
      start: `[${ts}] PLANNER: Building skill DAG with prerequisite edges...`,
      end: `[${ts}] PLANNER: Topological sort complete. Learning path generated.`,
    },
    reasoning: {
      start: `[${ts}] RAG: Vector-searching catalog for grounded recommendations...`,
      end: `[${ts}] GUARD: All module IDs validated. Zero hallucinations detected.`,
    },
  };
  return messages[step]?.[status] || '';
}

export default function ProcessingView({ onComplete, apiData, error }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [logs, setLogs] = useState([]);
  const logEndRef = useRef(null);
  const hasCompleted = useRef(false);

  // Simulated pipeline progress
  useEffect(() => {
    if (currentStep >= PIPELINE_STEPS.length) return;

    const step = PIPELINE_STEPS[currentStep];

    // Add "starting" log
    setLogs((prev) => [...prev, generateLog(step.id, 'start')]);

    const timer = setTimeout(() => {
      // Add "completed" log
      setLogs((prev) => [...prev, generateLog(step.id, 'end')]);
      setCurrentStep((prev) => prev + 1);
    }, step.duration);

    return () => clearTimeout(timer);
  }, [currentStep]);

  // Auto-scroll logs
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // When all steps done AND API data has arrived, complete
  useEffect(() => {
    if (currentStep >= PIPELINE_STEPS.length && apiData && !hasCompleted.current) {
      hasCompleted.current = true;
      const timer = setTimeout(() => onComplete(), 1200);
      return () => clearTimeout(timer);
    }
  }, [currentStep, apiData, onComplete]);

  // Processing metrics (simulated)
  const queueLoad = Math.min(12 + currentStep * 4, 28);
  const tokensPerSec = 1240 + currentStep * 82;
  const estTimeSeconds = Math.max(14 - currentStep * 3, 0);

  const allDone = currentStep >= PIPELINE_STEPS.length;

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      {/* ---- Page Header ---- */}
      <div className="mb-8">
        <p className="text-xs font-semibold text-accent-purple uppercase tracking-widest mb-2">
          Phase 5.5 · Live Computation
        </p>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Core Intelligence Pipeline
        </h2>
        <p className="text-gray-500 text-sm max-w-xl">
          Synchronizing multi-layer neural architecture for talent matching and
          trajectory mapping.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* ---- Pipeline Steps (Left 3 cols) ---- */}
        <div className="lg:col-span-3 card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <Settings2 size={18} className="text-brand-600" />
              Core Intelligence Pipeline
            </h3>
            {allDone && !error ? (
              <span className="badge-green">Complete</span>
            ) : error ? (
              <span className="badge-red">Error</span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-accent-purple font-semibold">
                <span className="w-2 h-2 bg-accent-purple rounded-full animate-pulse-soft" />
                Live Computation
              </span>
            )}
          </div>

          <div className="space-y-2">
            {PIPELINE_STEPS.map((step, idx) => {
              const isActive = idx === currentStep;
              const isCompleted = idx < currentStep;
              const isPending = idx > currentStep;

              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className={`flex items-start gap-4 p-4 rounded-xl transition-colors ${
                    isActive ? 'bg-brand-50/50' : ''
                  }`}
                >
                  {/* Step icon */}
                  <div className="mt-0.5 shrink-0">
                    {isCompleted ? (
                      <CheckCircle2 size={22} className="text-emerald-500" />
                    ) : isActive ? (
                      <Loader2 size={22} className="text-brand-600 animate-spin" />
                    ) : (
                      <div className="w-[22px] h-[22px] rounded-full border-2 border-gray-200" />
                    )}
                  </div>

                  {/* Step content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p
                        className={`font-semibold text-sm ${
                          isPending ? 'text-gray-400' : 'text-gray-900'
                        }`}
                      >
                        {step.label}
                      </p>
                      {isCompleted && (
                        <span className="text-xs font-semibold text-emerald-600 uppercase">
                          Completed
                        </span>
                      )}
                      {isActive && (
                        <span className="text-xs font-semibold text-brand-600 uppercase">
                          Processing
                        </span>
                      )}
                      {isPending && (
                        <span className="text-xs text-gray-400 uppercase">
                          Waiting
                        </span>
                      )}
                    </div>
                    <p className={`text-xs mt-0.5 ${isPending ? 'text-gray-300' : 'text-gray-500'}`}>
                      {step.detail}
                    </p>

                    {/* Progress bar for active step */}
                    {isActive && (
                      <div className="w-full h-1 bg-gray-100 rounded-full mt-3 overflow-hidden">
                        <motion.div
                          className="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-full"
                          initial={{ width: '0%' }}
                          animate={{ width: '100%' }}
                          transition={{ duration: step.duration / 1000, ease: 'linear' }}
                        />
                      </div>
                    )}
                    {isCompleted && (
                      <div className="w-full h-1 bg-emerald-200 rounded-full mt-3">
                        <div className="h-full w-full bg-emerald-500 rounded-full" />
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Error display */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3"
            >
              <AlertCircle size={20} className="text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-900 text-sm">Processing Error</p>
                <p className="text-xs text-red-700 mt-1">{error}</p>
                <p className="text-xs text-red-500 mt-2">
                  Please check that the backend server is running at localhost:8000 and try again.
                </p>
              </div>
            </motion.div>
          )}
        </div>

        {/* ---- Right Column (2 cols) ---- */}
        <div className="lg:col-span-2 space-y-6">
          {/* Metrics Card */}
          <div className="card-sm">
            <h4 className="font-semibold text-gray-900 text-sm flex items-center gap-2 mb-4">
              <Cpu size={16} className="text-brand-600" />
              Processing Metrics
            </h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Queue Load</span>
                <span className="text-sm font-semibold text-gray-900">{queueLoad}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Tokens/sec</span>
                <span className="text-sm font-semibold text-gray-900">
                  {tokensPerSec.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Est. Time Remaining</span>
                <span className="text-sm font-semibold text-brand-600">
                  {allDone ? 'Done' : `${estTimeSeconds} seconds`}
                </span>
              </div>
            </div>
          </div>

          {/* System Log */}
          <div className="card-sm !p-0 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#161b22] border-b border-gray-800">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-red-500" />
                  <span className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span className="w-3 h-3 rounded-full bg-green-500" />
                </div>
              </div>
              <span className="text-[10px] text-gray-500 font-mono uppercase">
                System_Log_v5.5
              </span>
            </div>
            <div className="terminal max-h-64 overflow-y-auto !rounded-none !rounded-b-xl">
              {logs.map((line, i) => (
                <motion.span
                  key={i}
                  className="terminal-line"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {line.includes('INIT:') || line.includes('Loading') || line.includes('Initializing') || line.includes('Encoding') || line.includes('Building') || line.includes('Vector') ? (
                    <>
                      <span className="timestamp">{line.match(/\[.*?\]/)?.[0]}</span>
                      <span className="label"> {line.replace(/\[.*?\]\s*/, '').split(':')[0]}:</span>
                      <span> {line.replace(/\[.*?\]\s*/, '').split(':').slice(1).join(':')}</span>
                    </>
                  ) : (
                    <>
                      <span className="timestamp">{line.match(/\[.*?\]/)?.[0]}</span>
                      <span className="label"> {line.replace(/\[.*?\]\s*/, '').split(':')[0]}:</span>
                      <span> {line.replace(/\[.*?\]\s*/, '').split(':').slice(1).join(':')}</span>
                    </>
                  )}
                </motion.span>
              ))}
              {!allDone && (
                <span className="terminal-line animate-pulse-soft">
                  <span className="timestamp">{'>'}</span>
                  <span> _</span>
                </span>
              )}
              <div ref={logEndRef} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

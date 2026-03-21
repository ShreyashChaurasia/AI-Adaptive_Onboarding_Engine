import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Loader2,
  AlertCircle,
  Clock3,
  Server,
  FileText,
  Settings2,
  XCircle,
} from 'lucide-react';
import { getApiConnectionHint } from '../api';

const PIPELINE_STEPS = [
  {
    id: 'request',
    label: 'Validate Inputs',
    detail: 'Sending the resume and job description to the learning path endpoint.',
    duration: 1200,
  },
  {
    id: 'parsing',
    label: 'Parse Documents',
    detail: 'Extracting structured candidate and role data from both files.',
    duration: 1500,
  },
  {
    id: 'gap-detection',
    label: 'Detect Skill Gaps',
    detail: 'Comparing candidate skills with role requirements.',
    duration: 1700,
  },
  {
    id: 'path-planning',
    label: 'Build Learning Path',
    detail: 'Ordering modules around prerequisites and missing skills.',
    duration: 1600,
  },
  {
    id: 'reasoning',
    label: 'Prepare Module Insights',
    detail: 'Generating the reasoning view for each recommended module.',
    duration: 1800,
  },
];

function createLog(source, message, tone = 'info') {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    time: new Date().toLocaleTimeString('en-US', { hour12: false }),
    source,
    message,
    tone,
  };
}

function formatElapsed(ms) {
  const totalSeconds = Math.max(Math.floor(ms / 1000), 0);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

export default function ProcessingView({
  onComplete,
  apiData,
  error,
  status,
  resumeFileName,
  jdFileName,
}) {
  const [currentStep, setCurrentStep] = useState(0);
  const [logs, setLogs] = useState([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const logEndRef = useRef(null);
  const hasCompleted = useRef(false);
  const hasLoggedOutcome = useRef(false);
  const loggedSteps = useRef(new Set());
  const startTimeRef = useRef(Date.now());

  const appendLog = useCallback((source, message, tone = 'info') => {
    setLogs((prev) => [...prev, createLog(source, message, tone)]);
  }, []);

  useEffect(() => {
    if (status !== 'processing') return;

    hasCompleted.current = false;
    hasLoggedOutcome.current = false;
    loggedSteps.current = new Set();
    startTimeRef.current = Date.now();
    setElapsedMs(0);
    setCurrentStep(0);
    setLogs([
      createLog('CLIENT', 'Analysis started from the web UI.'),
      createLog(
        'FILES',
        `Resume: ${resumeFileName || 'Not provided'} | Job description: ${jdFileName || 'Not provided'}.`
      ),
      createLog('API', 'POST /api/learning-path request sent.'),
    ]);
  }, [status, resumeFileName, jdFileName]);

  useEffect(() => {
    if (status !== 'processing') return;

    const timer = setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current);
    }, 1000);

    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status !== 'processing') return;

    const step = PIPELINE_STEPS[currentStep];
    if (!step) return;

    if (!loggedSteps.current.has(step.id)) {
      loggedSteps.current.add(step.id);
      appendLog('STATUS', `Estimated current stage: ${step.label}.`);
    }

    if (currentStep >= PIPELINE_STEPS.length - 1) return;

    const timer = setTimeout(() => {
      setCurrentStep((prev) => Math.min(prev + 1, PIPELINE_STEPS.length - 1));
    }, step.duration);

    return () => clearTimeout(timer);
  }, [status, currentStep, appendLog]);

  useEffect(() => {
    if (status !== 'success' || hasLoggedOutcome.current) return;

    hasLoggedOutcome.current = true;
    setElapsedMs(Date.now() - startTimeRef.current);
    setCurrentStep(PIPELINE_STEPS.length);
    appendLog('API', 'Analysis completed successfully and results were received.', 'success');
    appendLog(
      'RESULT',
      `${apiData?.steps?.length || 0} pathway steps, ${apiData?.total_gaps || 0} gaps, ${apiData?.coverage_pct || 0}% required coverage.`,
      'success'
    );

    if (!hasCompleted.current) {
      hasCompleted.current = true;
      const timer = setTimeout(() => onComplete(), 900);
      return () => clearTimeout(timer);
    }
  }, [status, apiData, appendLog, onComplete]);

  useEffect(() => {
    if (status !== 'error' || hasLoggedOutcome.current) return;

    hasLoggedOutcome.current = true;
    setElapsedMs(Date.now() - startTimeRef.current);
    appendLog('ERROR', error || 'Analysis failed before results were returned.', 'error');
  }, [status, error, appendLog]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const activeStep = PIPELINE_STEPS[Math.min(currentStep, PIPELINE_STEPS.length - 1)];
  const allDone = status === 'success';
  const hasError = status === 'error';
  const requestStatusLabel = allDone ? 'Completed' : hasError ? 'Stopped' : 'Running';
  const requestStatusClass = allDone ? 'badge-green' : hasError ? 'badge-red' : 'badge-blue';

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Processing Analysis
        </h2>
        <p className="text-gray-500 text-sm max-w-2xl">
          The request stays in this view until the backend returns a result. Stage progress is estimated locally,
          and errors stop the pipeline immediately instead of continuing to a fake completed state.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 card">
          <div className="flex items-center justify-between mb-6 gap-4">
            <div>
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <Settings2 size={18} className="text-brand-600" />
                Core Intelligence Pipeline
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                {hasError
                  ? 'Processing stopped after the request failed.'
                  : allDone
                    ? 'All stages completed after a successful response.'
                    : 'Tracking the current stage while the request is in flight.'}
              </p>
            </div>

            <span className={requestStatusClass}>{requestStatusLabel}</span>
          </div>

          <div className="space-y-2">
            {PIPELINE_STEPS.map((step, idx) => {
              const isCompleted = allDone || idx < currentStep;
              const isFailed = hasError && idx === currentStep;
              const isActive = !allDone && !hasError && idx === currentStep;
              const isPending = !isCompleted && !isFailed && !isActive;

              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className={`flex items-start gap-4 p-4 rounded-xl transition-colors ${
                    isActive ? 'bg-brand-50/50' : isFailed ? 'bg-red-50/60' : ''
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {isCompleted ? (
                      <CheckCircle2 size={22} className="text-emerald-500" />
                    ) : isFailed ? (
                      <XCircle size={22} className="text-red-500" />
                    ) : isActive ? (
                      <Loader2 size={22} className="text-brand-600 animate-spin" />
                    ) : (
                      <div className="w-[22px] h-[22px] rounded-full border-2 border-gray-200" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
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
                      {isFailed && (
                        <span className="text-xs font-semibold text-red-600 uppercase">
                          Failed
                        </span>
                      )}
                      {isActive && (
                        <span className="text-xs font-semibold text-brand-600 uppercase">
                          Running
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

                    {isActive && (
                      <div className="w-full h-1 bg-gray-100 rounded-full mt-3 overflow-hidden">
                        <motion.div
                          className="h-full w-2/5 bg-gradient-to-r from-brand-500 to-brand-300 rounded-full"
                          initial={{ x: '-120%' }}
                          animate={{ x: '280%' }}
                          transition={{ duration: 1.2, ease: 'linear', repeat: Infinity }}
                        />
                      </div>
                    )}
                    {isCompleted && (
                      <div className="w-full h-1 bg-emerald-200 rounded-full mt-3">
                        <div className="h-full w-full bg-emerald-500 rounded-full" />
                      </div>
                    )}
                    {isFailed && (
                      <div className="w-full h-1 bg-red-100 rounded-full mt-3">
                        <div className="h-full w-2/5 bg-red-500 rounded-full" />
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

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
                  {getApiConnectionHint()}
                </p>
              </div>
            </motion.div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="card-sm">
            <h4 className="font-semibold text-gray-900 text-sm flex items-center gap-2 mb-4">
              <Server size={16} className="text-brand-600" />
              Request Status
            </h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-gray-500">Status</span>
                <span className={requestStatusClass}>{requestStatusLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-gray-500">Current Stage</span>
                <span className="font-semibold text-gray-900 text-right">
                  {allDone ? 'Results ready' : activeStep?.label || 'Preparing'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-gray-500 flex items-center gap-1.5">
                  <Clock3 size={14} />
                  Elapsed
                </span>
                <span className="font-semibold text-gray-900">{formatElapsed(elapsedMs)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-gray-500">Endpoint</span>
                <span className="font-mono text-xs text-gray-700">/api/learning-path</span>
              </div>
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-gray-500 flex items-center gap-1.5">
                    <FileText size={14} />
                    Resume
                  </span>
                  <span className="text-right text-gray-700 text-xs">
                    {resumeFileName || 'Not attached'}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-gray-500 flex items-center gap-1.5">
                    <FileText size={14} />
                    Job Description
                  </span>
                  <span className="text-right text-gray-700 text-xs">
                    {jdFileName || 'Not attached'}
                  </span>
                </div>
                {allDone && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-gray-500">Modules Returned</span>
                    <span className="font-semibold text-gray-900">{apiData?.steps?.length || 0}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card-sm !p-0 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#161b22] border-b border-gray-800">
              <div className="flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-500" />
                <span className="w-3 h-3 rounded-full bg-yellow-500" />
                <span className="w-3 h-3 rounded-full bg-green-500" />
              </div>
              <span className="text-[10px] text-gray-500 font-mono uppercase">
                Live_Request_Log
              </span>
            </div>
            <div className="terminal max-h-72 overflow-y-auto !rounded-none !rounded-b-xl">
              {logs.map((log) => (
                <motion.span
                  key={log.id}
                  className="terminal-line"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <span className="timestamp">[{log.time}]</span>
                  <span
                    className={`label ${
                      log.tone === 'error'
                        ? '!text-red-400'
                        : log.tone === 'success'
                          ? '!text-emerald-400'
                          : ''
                    }`}
                  >
                    {' '}
                    {log.source}:
                  </span>
                  <span> {log.message}</span>
                </motion.span>
              ))}
              {status === 'processing' && (
                <span className="terminal-line animate-pulse-soft">
                  <span className="timestamp">[live]</span>
                  <span className="label"> STATUS:</span>
                  <span> Waiting for the backend response...</span>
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

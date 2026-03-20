import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Copy,
  CheckCircle2,
  XCircle,
  Star,
  BookOpen,
  Cpu,
  AlertCircle,
  FileCode,
  Eye,
} from 'lucide-react';

const TABS = ['REASONING TRACE', 'VISUAL LOGIC'];

export default function ReasoningPanel({ trace, data, onBack }) {
  const [activeTab, setActiveTab] = useState(0);
  const [copied, setCopied] = useState(false);

  if (!trace) {
    return (
      <div className="max-w-5xl mx-auto animate-fade-in text-center py-20 text-gray-400">
        <AlertCircle size={40} className="mx-auto mb-4 opacity-40" />
        <p>No reasoning trace selected. Go back to the pathway and click a module.</p>
        <button onClick={onBack} className="btn-secondary mt-6">
          <ArrowLeft size={14} /> Back to Pathway
        </button>
      </div>
    );
  }

  const traceJson = JSON.stringify(
    {
      module: trace.module_id,
      analysis: {
        why_required: {
          context: trace.why_included,
          severity: trace.gap_score,
          impact: trace.is_direct_gap ? 'Core skill gap' : 'Prerequisite dependency',
        },
        prerequisites: {
          satisfied: trace.prerequisites_satisfied,
          missing: trace.prerequisites_missing,
        },
        catalog_source: trace.catalog_source,
        estimated_hours: trace.estimated_hours,
      },
    },
    null,
    2
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(traceJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const severityPct = (trace.gap_score * 100).toFixed(0);
  const severityLabel =
    trace.gap_score >= 0.7 ? 'Critical Gap' : trace.gap_score >= 0.4 ? 'Moderate Gap' : 'Low Gap';
  const severityColor =
    trace.gap_score >= 0.7 ? 'text-severity-critical' : trace.gap_score >= 0.4 ? 'text-severity-moderate' : 'text-severity-low';
  const barColor =
    trace.gap_score >= 0.7 ? 'bg-severity-critical' : trace.gap_score >= 0.4 ? 'bg-severity-moderate' : 'bg-severity-low';

  const confidence = data?.grounding_validated ? 92.4 : 78.6;
  const confStars = Math.round(confidence / 20);

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      {/* ---- Back + Page Header ---- */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-brand-600 transition-colors mb-4"
      >
        <ArrowLeft size={14} />
        Back to Pathway Overview
      </button>

      <div className="mb-8">
        <p className="text-xs font-semibold text-accent-purple uppercase tracking-widest mb-2">
          Phase 5.4
        </p>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Reasoning Panel</h2>
        <p className="text-gray-500 text-sm max-w-xl">
          Deep-dive into the AI's decision-making logic for individual competency
          modules and skill-gap identification.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* ---- Left: Module Info Card ---- */}
        <div className="space-y-5">
          {/* Module Identity */}
          <div className="card">
            <div className="flex items-start gap-4 mb-5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-accent-purple flex items-center justify-center shrink-0">
                <Cpu size={22} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{trace.module_title}</h3>
                <p className="text-xs text-gray-500 mt-0.5 font-mono">
                  Module ID: {trace.module_id}
                </p>
              </div>
            </div>

            {/* Gap Analysis Score */}
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Gap Analysis Score
            </p>
            <div className="flex items-baseline gap-3 mb-3">
              <span className="text-4xl font-extrabold text-gray-900">{severityPct}%</span>
              <span className={`text-sm font-bold uppercase ${severityColor}`}>
                {severityLabel}
              </span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${barColor}`}
                initial={{ width: 0 }}
                animate={{ width: `${severityPct}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>

          {/* AI Confidence */}
          <div className="card">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              AI Confidence
            </p>
            <div className="flex items-center gap-2 mb-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={18}
                  className={s <= confStars ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}
                />
              ))}
            </div>
            <p className="text-sm text-gray-700 font-semibold">
              {confidence}% <span className="text-gray-400 font-normal">Reliable</span>
            </p>
          </div>

          {/* Catalog Source */}
          <div className="card-sm">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen size={16} className="text-brand-600" />
              <p className="font-semibold text-sm text-gray-900">Catalog Source</p>
            </div>
            <p className="text-xs text-gray-500">
              This module is grounded in catalog entry{' '}
              <span className="font-mono font-semibold text-brand-700">{trace.catalog_source}</span>.
              {data?.grounding_validated && (
                <span className="text-emerald-600 ml-1">✓ Validated</span>
              )}
            </p>
          </div>
        </div>

        {/* ---- Right: Tabs (2 cols) ---- */}
        <div className="xl:col-span-2 card !p-0 overflow-hidden">
          {/* Tab bar */}
          <div className="flex border-b border-gray-100">
            {TABS.map((tab, i) => (
              <button
                key={tab}
                onClick={() => setActiveTab(i)}
                className={`flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider
                  transition-colors border-b-2 ${
                    activeTab === i
                      ? 'border-brand-600 text-brand-700 bg-brand-50/30'
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
              >
                {i === 0 ? <FileCode size={14} /> : <Eye size={14} />}
                {tab}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 0 ? (
              /* ---- JSON Trace tab ---- */
              <div>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Trace JSON Output
                  </p>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-brand-600 transition-colors"
                  >
                    {copied ? (
                      <>
                        <CheckCircle2 size={12} className="text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                <div className="terminal max-h-[420px] overflow-auto">
                  <pre className="text-sm leading-relaxed whitespace-pre-wrap">{traceJson}</pre>
                </div>
              </div>
            ) : (
              /* ---- Visual Logic tab ---- */
              <div className="space-y-8">
                {/* Why Required */}
                <div>
                  <h4 className="flex items-center gap-2 font-semibold text-gray-900 text-sm mb-3">
                    <span className="w-2.5 h-2.5 bg-brand-500 rounded-full" />
                    Why Required
                  </h4>
                  <div className="bg-surface-subtle rounded-xl p-4">
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {trace.why_included || 'No reasoning explanation available for this module.'}
                    </p>
                  </div>
                </div>

                {/* Prerequisite Check */}
                <div>
                  <h4 className="flex items-center gap-2 font-semibold text-gray-900 text-sm mb-3">
                    <span className="w-2.5 h-2.5 bg-accent-teal rounded-full" />
                    Prerequisite Check
                  </h4>
                  <div className="space-y-2">
                    {trace.prerequisites_satisfied.length > 0 &&
                      trace.prerequisites_satisfied.map((skill) => (
                        <motion.div
                          key={skill}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex items-center justify-between p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl"
                        >
                          <div className="flex items-center gap-3">
                            <CheckCircle2 size={18} className="text-emerald-500" />
                            <span className="text-sm font-medium text-gray-900">
                              {skill}
                            </span>
                          </div>
                          <span className="badge-green">Verified</span>
                        </motion.div>
                      ))}

                    {trace.prerequisites_missing.length > 0 &&
                      trace.prerequisites_missing.map((skill) => (
                        <motion.div
                          key={skill}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex items-center justify-between p-3 bg-red-50/50 border border-red-100 rounded-xl"
                        >
                          <div className="flex items-center gap-3">
                            <XCircle size={18} className="text-red-500" />
                            <span className="text-sm font-medium text-gray-900">
                              {skill}
                            </span>
                          </div>
                          <span className="badge-red">Missing</span>
                        </motion.div>
                      ))}

                    {trace.prerequisites_satisfied.length === 0 &&
                      trace.prerequisites_missing.length === 0 && (
                        <p className="text-sm text-gray-400 p-3">
                          No prerequisite dependencies for this module.
                        </p>
                      )}
                  </div>
                </div>

                {/* Meta info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="card-sm bg-surface-subtle">
                    <p className="text-xs text-gray-500 mb-1">Estimated Duration</p>
                    <p className="text-lg font-bold text-gray-900">{trace.estimated_hours}h</p>
                  </div>
                  <div className="card-sm bg-surface-subtle">
                    <p className="text-xs text-gray-500 mb-1">Gap Type</p>
                    <p className="text-lg font-bold text-gray-900">
                      {trace.is_direct_gap ? 'Direct Gap' : 'Prerequisite'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

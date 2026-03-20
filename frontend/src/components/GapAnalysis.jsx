import React from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  Star,
} from 'lucide-react';

function severityLabel(gapScore) {
  if (gapScore >= 0.7) return { text: 'Critical', cls: 'severity-critical', badge: 'badge-red' };
  if (gapScore >= 0.4) return { text: 'Moderate', cls: 'severity-moderate', badge: 'badge-orange' };
  return { text: 'Low Gap', cls: 'severity-low', badge: 'badge-green' };
}

function matchIcon(similarity) {
  if (similarity >= 0.75) return <CheckCircle2 size={14} className="text-emerald-500" />;
  if (similarity >= 0.5) return <AlertTriangle size={14} className="text-amber-500" />;
  return <XCircle size={14} className="text-red-500" />;
}

export default function GapAnalysis({ data, onViewPathway }) {
  if (!data) return null;

  const {
    candidate_name = 'Unknown',
    role_title = '',
    domain = 'technical',
    steps = [],
    reasoning_traces = [],
    total_modules = 0,
    total_hours = 0,
    direct_gap_skills = [],
    skills_added_as_prereqs = [],
    grounding_validated = false,
  } = data;

  // Build a simple gap list from reasoning traces
  const gaps = reasoning_traces.filter((t) => t.is_direct_gap);
  const prereqs = reasoning_traces.filter((t) => !t.is_direct_gap);

  // Coverage percentage (inverse of gap ratio)
  const totalSkillsRequired = gaps.length + (steps.length - gaps.length);
  const matchedCount = Math.max(totalSkillsRequired - gaps.length, 0);
  const coveragePct = totalSkillsRequired > 0
    ? ((matchedCount / totalSkillsRequired) * 100).toFixed(1)
    : 100;

  return (
    <div className="max-w-7xl mx-auto animate-fade-in">
      {/* ---- Page Header ---- */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <p className="text-xs font-semibold text-brand-600 uppercase tracking-widest mb-2">
            Phase 5.2
          </p>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Gap Analysis View</h2>
          <p className="text-gray-500 text-sm max-w-xl">
            A curated comparison of candidate proficiency against structural role
            requirements, identified through neural cross-referencing.
          </p>
        </div>

        {/* Aggregate Fit Score */}
        <div className="text-right shrink-0 ml-6">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Aggregate Fit Score</p>
          <p className="text-4xl font-extrabold text-gradient">{coveragePct}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* ---- Comparison Table (3 cols) ---- */}
        <div className="xl:col-span-3 card !p-0 overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-4 gap-4 px-6 py-3 bg-surface-subtle border-b border-gray-100">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Core Competency
            </span>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Candidate Skill
            </span>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Role Requirement
            </span>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">
              Severity
            </span>
          </div>

          {/* Table rows */}
          <div className="divide-y divide-gray-50">
            {reasoning_traces.length > 0 ? (
              reasoning_traces.map((trace, idx) => {
                const sev = severityLabel(trace.gap_score);
                const domainLabel = domain.toUpperCase().replace('_', ' ');

                return (
                  <motion.div
                    key={trace.module_id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="grid grid-cols-4 gap-4 px-6 py-4 hover:bg-surface-muted transition-colors"
                  >
                    {/* Competency */}
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">
                        {trace.gap_identified}
                      </p>
                      <span className={`inline-block mt-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        domain === 'technical' ? 'bg-blue-100 text-blue-700' :
                        domain === 'operational' ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {domainLabel}
                      </span>
                    </div>

                    {/* Candidate skill */}
                    <div className="flex items-center gap-2">
                      {trace.prerequisites_satisfied.length > 0 ? (
                        <>
                          {matchIcon(1 - trace.gap_score)}
                          <span className={`text-sm ${trace.gap_score >= 0.7 ? 'text-red-600 font-medium' : 'text-gray-700'}`}>
                            {trace.prerequisites_satisfied.slice(0, 2).join(', ') || 'None'}
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle size={14} className="text-red-400" />
                          <span className="text-sm text-red-500">Not found</span>
                        </>
                      )}
                    </div>

                    {/* Role requirement */}
                    <p className="text-sm text-gray-700">
                      {trace.module_title}
                    </p>

                    {/* Severity */}
                    <div className="text-right">
                      <span className={`${sev.cls} text-sm`}>{sev.text}</span>
                      {trace.gap_score >= 0.4 && (
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          Score: {(trace.gap_score * 100).toFixed(0)}%
                        </p>
                      )}
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="p-12 text-center text-gray-400">
                <BarChart3 size={40} className="mx-auto mb-3 opacity-40" />
                <p className="text-sm">No gap data available</p>
              </div>
            )}
          </div>
        </div>

        {/* ---- AI Inference Sidebar (1 col) ---- */}
        <div className="space-y-5">
          <div className="card">
            <h4 className="font-semibold text-gray-900 text-sm flex items-center gap-2 mb-4">
              <Sparkles size={16} className="text-accent-purple" />
              AI Inference
            </h4>
            <p className="text-sm text-gray-600 leading-relaxed italic">
              &ldquo;{candidate_name} shows competencies across {matchedCount} matched skill areas
              but requires targeted development in {gaps.length} critical competencies
              for the {role_title} role. The adaptive pathway covers {total_hours} hours
              of structured learning.&rdquo;
            </p>
            <div className="mt-5 pt-4 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">
                  Confidence Level
                </span>
                <span className="text-sm font-bold text-brand-600">
                  {grounding_validated ? '92%' : '78%'}
                </span>
              </div>
              <div className="flex gap-0.5 mt-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={14}
                    className={s <= 4 ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Summary stats */}
          <div className="card-sm">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Total Modules</span>
                <span className="font-semibold">{total_modules}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Training Hours</span>
                <span className="font-semibold">{total_hours}h</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Direct Gaps</span>
                <span className="font-semibold text-red-600">{direct_gap_skills.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Prerequisites</span>
                <span className="font-semibold text-amber-600">{skills_added_as_prereqs.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---- CTA ---- */}
      <div className="mt-8 flex justify-end">
        <motion.button
          onClick={onViewPathway}
          className="btn-primary"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          View Learning Pathway
          <ArrowRight size={16} />
        </motion.button>
      </div>
    </div>
  );
}

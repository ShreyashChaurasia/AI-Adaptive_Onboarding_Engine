import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  buildComparisonRows,
  getDomainMeta,
  getSeverityMeta,
} from '../analysisModel';

function statusBadge(row) {
  if (row.status === 'covered') {
    return <span className="badge-green">Covered</span>;
  }

  const severity = getSeverityMeta(row.gapScore);
  return <span className={severity.badgeClass}>{severity.label} Gap</span>;
}

export default function GapAnalysis({ data, onViewPathway }) {
  if (!data) return null;

  const {
    candidate_name = 'Unknown',
    role_title = '',
    domain = 'technical',
    matched_skills = [],
    gaps = [],
    coverage_pct = 0,
    total_required = 0,
    total_gaps = 0,
    total_modules = 0,
    total_hours = 0,
    direct_gap_skills = [],
    skills_added_as_prereqs = [],
    grounding_validated = false,
  } = data;

  const domainMeta = getDomainMeta(domain);
  const comparisonRows = buildComparisonRows(data);
  const requiredGaps = gaps.filter((gap) => gap.is_required);
  const preferredGaps = gaps.filter((gap) => !gap.is_required);
  const topGap = gaps[0];

  return (
    <div className="max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-start justify-between mb-8 gap-6">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className={domainMeta.badgeClass}>{domainMeta.label}</span>
            <span className="badge-gray">{comparisonRows.length} role skills evaluated</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Gap Analysis View</h2>
          <p className="text-gray-500 text-sm max-w-2xl">
            Real gap-analysis results for {candidate_name} against the {role_title} role. This
            view now uses the ranked gaps and semantic matches returned by the backend, aligned
            with the current dataset and catalog.
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Required Coverage</p>
          <p className="text-4xl font-extrabold text-gradient">{coverage_pct}%</p>
          <p className="text-xs text-gray-500 mt-1">{total_required} required skills assessed</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div className="xl:col-span-3 card !p-0 overflow-hidden">
          <div className="grid grid-cols-[1.2fr_1.3fr_0.8fr_0.9fr] gap-4 px-6 py-3 bg-surface-subtle border-b border-gray-100">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Role Skill
            </span>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Candidate Signal
            </span>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Requirement
            </span>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">
              Status
            </span>
          </div>

          <div className="divide-y divide-gray-50">
            {comparisonRows.length > 0 ? (
              comparisonRows.map((row, idx) => {
                const severity = row.status === 'gap' ? getSeverityMeta(row.gapScore) : null;

                return (
                  <motion.div
                    key={row.key}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="grid grid-cols-[1.2fr_1.3fr_0.8fr_0.9fr] gap-4 px-6 py-4 hover:bg-surface-muted transition-colors"
                  >
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{row.roleSkill}</p>
                      {row.status === 'gap' && (
                        <p className="text-[11px] text-gray-400 mt-1">
                          Priority {(row.priorityScore || 0).toFixed(3)}
                        </p>
                      )}
                    </div>

                    <div className="text-sm text-gray-700">
                      {row.status === 'covered' ? (
                        <div className="flex items-center gap-2">
                          <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                          <span>{row.candidateSignal}</span>
                        </div>
                      ) : (
                        <div>
                          <p className="text-gray-700">{row.candidateSignal}</p>
                          <p className="text-[11px] text-gray-400 mt-1">
                            Gap score {Math.round((row.gapScore || 0) * 100)}%
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center">
                      <span className={row.requirement === 'Required' ? 'badge-red' : 'badge-blue'}>
                        {row.requirement}
                      </span>
                    </div>

                    <div className="text-right">
                      {statusBadge(row)}
                      {severity && (
                        <p className={`text-[11px] mt-1 ${severity.toneClass}`}>
                          Action needed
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

        <div className="space-y-5">
          <div className="card">
            <h4 className="font-semibold text-gray-900 text-sm flex items-center gap-2 mb-4">
              <Sparkles size={16} className="text-accent-purple" />
              Summary
            </h4>
            <p className="text-sm text-gray-600 leading-relaxed">
              {candidate_name} currently covers {matched_skills.length} role-aligned skills. The
              backend identified {requiredGaps.length} required gaps and {preferredGaps.length}{' '}
              preferred gaps, then expanded the pathway with {skills_added_as_prereqs.length}{' '}
              prerequisite steps from the updated catalog.
            </p>
            {topGap && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-red-600 mb-1">
                  Highest Priority Gap
                </p>
                <p className="text-sm font-semibold text-gray-900">{topGap.skill}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Priority {topGap.priority_score?.toFixed(3) || '0.000'} · closest signal{' '}
                  {topGap.closest_candidate_skill || 'none'}
                </p>
              </div>
            )}
          </div>

          <div className="card-sm">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Matched Skills</span>
                <span className="font-semibold text-emerald-600">{matched_skills.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Gaps</span>
                <span className="font-semibold text-red-600">{total_gaps}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Learning Modules</span>
                <span className="font-semibold">{total_modules}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Training Hours</span>
                <span className="font-semibold">{total_hours}h</span>
              </div>
            </div>
          </div>

          <div className="card-sm">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck size={16} className="text-brand-600" />
              <p className="font-semibold text-sm text-gray-900">Pathway Integrity</p>
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <p className="flex items-center justify-between">
                <span>Grounding validation</span>
                <span className={grounding_validated ? 'badge-green' : 'badge-orange'}>
                  {grounding_validated ? 'Validated' : 'Fallback Used'}
                </span>
              </p>
              <p className="flex items-center justify-between">
                <span>Direct gap steps</span>
                <span className="font-semibold text-gray-900">{direct_gap_skills.length}</span>
              </p>
              <p className="flex items-center justify-between">
                <span>Prerequisite steps</span>
                <span className="font-semibold text-gray-900">{skills_added_as_prereqs.length}</span>
              </p>
            </div>
          </div>

          {direct_gap_skills.length > 0 && (
            <div className="card-sm">
              <div className="flex items-center gap-2 mb-3">
                <Target size={16} className="text-red-500" />
                <p className="font-semibold text-sm text-gray-900">Direct Gaps in Path</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {direct_gap_skills.map((skill) => (
                  <span key={skill} className="badge-red">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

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

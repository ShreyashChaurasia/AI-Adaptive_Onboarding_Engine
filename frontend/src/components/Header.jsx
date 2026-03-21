import React from 'react';
import { getDomainMeta } from '../analysisModel';

const VIEW_TITLES = {
  upload: 'Start Analysis',
  processing: 'Processing',
  'gap-analysis': 'Gap Analysis',
  pathway: 'Learning Pathway',
  reasoning: 'Module Insight',
};

export default function Header({ candidateName, roleTitle, domain, currentView }) {
  const domainMeta = getDomainMeta(domain);

  return (
    <header className="min-h-16 bg-white border-b border-gray-100 flex items-center justify-between gap-4 px-6 py-3 lg:px-8 shrink-0">
      <div>
        <p className="text-sm font-semibold text-gray-900">
          {VIEW_TITLES[currentView] || 'Onboarding Engine'}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">
          Adaptive onboarding workflow
        </p>
      </div>

      {(candidateName || roleTitle) && (
        <div className="hidden md:flex items-center gap-2 text-xs text-gray-400 flex-wrap justify-end">
          {candidateName && (
            <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
              {candidateName}
            </span>
          )}
          {roleTitle && (
            <>
              <span>→</span>
              <span className="bg-brand-50 text-brand-700 px-2.5 py-1 rounded-full font-medium">
                {roleTitle}
              </span>
            </>
          )}
          {domain && (
            <span className={domainMeta.badgeClass}>
              {domainMeta.label}
            </span>
          )}
        </div>
      )}
    </header>
  );
}

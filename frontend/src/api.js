/**
 * API service layer for the AI-Adaptive Onboarding Engine.
 *
 * All endpoints accept multipart form data with resume + JD files.
 */

const API_BASE = '/api';

/**
 * Parse resume and JD to extract structured profiles.
 */
export async function parseDocuments(resumeFile, jdFile) {
  const form = new FormData();
  form.append('resume', resumeFile);
  form.append('jd', jdFile);

  const res = await fetch(`${API_BASE}/parse`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to parse documents');
  }

  return res.json();
}

/**
 * Run gap analysis — parse + normalise + detect gaps.
 */
export async function runGapAnalysis(resumeFile, jdFile) {
  const form = new FormData();
  form.append('resume', resumeFile);
  form.append('jd', jdFile);

  const res = await fetch(`${API_BASE}/gap-analysis`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Gap analysis failed');
  }

  return res.json();
}

/**
 * Full pipeline: parse → gaps → learning path → reasoning traces.
 * This is the main endpoint that drives the entire UI.
 */
export async function analyzeLearningPath(resumeFile, jdFile) {
  const form = new FormData();
  form.append('resume', resumeFile);
  form.append('jd', jdFile);

  const res = await fetch(`${API_BASE}/learning-path`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Learning path analysis failed');
  }

  return res.json();
}

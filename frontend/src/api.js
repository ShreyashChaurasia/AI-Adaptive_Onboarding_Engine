/**
 * API service layer for the AI-Adaptive Onboarding Engine.
 *
 * All endpoints accept multipart form data with resume + JD files.
 */

const DEFAULT_API_BASE = '/api';

function normaliseBaseUrl(baseUrl) {
  const trimmed = (baseUrl || '').trim();
  if (!trimmed) return DEFAULT_API_BASE;
  return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed;
}

export const API_BASE = normaliseBaseUrl(import.meta.env.VITE_API_BASE_URL);

export function buildApiUrl(path) {
  const normalisedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalisedPath}`;
}

export function getApiConnectionHint() {
  if (API_BASE.startsWith('http://') || API_BASE.startsWith('https://')) {
    return `Make sure the backend is reachable at ${API_BASE}.`;
  }

  return 'Make sure the frontend dev server is running with the /api proxy and the backend is available behind it.';
}

async function request(endpoint, options) {
  let res;

  try {
    res = await fetch(buildApiUrl(endpoint), options);
  } catch (err) {
    throw new Error(`Could not reach the API. ${getApiConnectionHint()}`);
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'API request failed');
  }

  return res.json();
}

/**
 * Parse resume and JD to extract structured profiles.
 */
export async function parseDocuments(resumeFile, jdFile) {
  const form = new FormData();
  form.append('resume', resumeFile);
  form.append('jd', jdFile);

  return request('/parse', {
    method: 'POST',
    body: form,
  });
}

/**
 * Run gap analysis — parse + normalise + detect gaps.
 */
export async function runGapAnalysis(resumeFile, jdFile) {
  const form = new FormData();
  form.append('resume', resumeFile);
  form.append('jd', jdFile);

  return request('/gap-analysis', {
    method: 'POST',
    body: form,
  });
}

/**
 * Full pipeline: parse → gaps → learning path → reasoning traces.
 * This is the main endpoint that drives the entire UI.
 */
export async function analyzeLearningPath(resumeFile, jdFile) {
  const form = new FormData();
  form.append('resume', resumeFile);
  form.append('jd', jdFile);

  return request('/learning-path', {
    method: 'POST',
    body: form,
  });
}

/**
 * Fetch the current training catalog summary so the UI reflects the latest dataset.
 */
export async function fetchCatalogSummary() {
  return request('/catalog-summary', {
    method: 'GET',
  });
}

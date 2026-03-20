const API_BASE = '/api';

/**
 * Run the full analysis pipeline.
 * @param {File} resumeFile - Resume file (PDF, DOCX, or TXT)
 * @param {string} jdText - Job description as plain text
 * @param {File|null} jdFile - Optional JD file upload
 * @returns {Promise<Object>} Full analysis response
 */
export async function analyzeDocuments(resumeFile, jdText, jdFile = null) {
  const formData = new FormData();
  formData.append('resume', resumeFile);

  if (jdFile) {
    formData.append('jd', jdFile);
  } else if (jdText) {
    formData.append('jd_text', jdText);
  } else {
    throw new Error('Provide either a JD file or JD text.');
  }

  const response = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(err.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * List recent analyses.
 * @returns {Promise<Array>} List of analysis summaries
 */
export async function getHistory() {
  const response = await fetch(`${API_BASE}/history`);
  if (!response.ok) throw new Error('Failed to fetch history');
  return response.json();
}

/**
 * Get full analysis details by ID.
 * @param {string} id - Analysis ID
 * @returns {Promise<Object>} Full analysis result
 */
export async function getAnalysisById(id) {
  const response = await fetch(`${API_BASE}/history/${id}`);
  if (!response.ok) throw new Error('Analysis not found');
  return response.json();
}

/**
 * Health check.
 * @returns {Promise<Object>}
 */
export async function healthCheck() {
  const response = await fetch('/health');
  return response.json();
}

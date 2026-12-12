import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const baseURL = API_BASE ? `${API_BASE}/api` : '/api';

const api = axios.create({ baseURL, timeout: 30000 });

api.interceptors.request.use((config) => {
  const adminToken = localStorage.getItem('admin_token');
  if (adminToken && (config.needsAuth || config.headers?.Authorization)) {
    config.headers.Authorization = config.headers.Authorization || `Bearer ${adminToken}`;
  }

  // Student test-session protection. The long token is issued after Start/Recovery and
  // never shown in the UI. It prevents guessing an attempt ID to read/change progress.
  const match = String(config.url || '').match(/\/attempts\/(\d+)(?:\/|$)/);
  if (match) {
    const attemptToken = sessionStorage.getItem(`attempt_access_token_${match[1]}`);
    if (attemptToken) config.headers['X-Attempt-Token'] = attemptToken;
  }
  return config;
});


api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config || {};
    const url = String(config.url || '');
    const match = url.match(/\/attempts\/(\d+)\/(progress|submit|submit-writing)(?:\?|$|\/)/);
    if (error.response?.status === 401 && match && !config._attemptRetried) {
      const attemptId = match[1];
      const code = sessionStorage.getItem(`attempt_resume_code_${attemptId}`) || '';
      if (code.length === 6) {
        config._attemptRetried = true;
        try {
          const recovered = await axios.post(`${baseURL}/attempts/resume`, { code });
          if (Number(recovered.data.attempt_id) === Number(attemptId) && recovered.data.access_token) {
            storeAttemptSession(attemptId, recovered.data.access_token, recovered.data.resume_code);
            config.headers = config.headers || {};
            config.headers['X-Attempt-Token'] = recovered.data.access_token;
            return api.request(config);
          }
        } catch {
          // Fall through to the original authorization error.
        }
      }
    }
    return Promise.reject(error);
  }
);

export function storeAttemptSession(attemptId, accessToken, resumeCode) {
  if (accessToken) sessionStorage.setItem(`attempt_access_token_${attemptId}`, accessToken);
  if (resumeCode) sessionStorage.setItem(`attempt_resume_code_${attemptId}`, resumeCode);
}

export function mediaUrl(path) {
  if (!path) return path;
  return `${API_BASE}${path}`;
}

export function publicApiUrl(path) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseURL}${cleanPath}`;
}

export default api;

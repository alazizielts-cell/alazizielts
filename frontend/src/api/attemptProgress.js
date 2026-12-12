import api, { storeAttemptSession } from './client';

const saveQueues = new Map();

export async function loadAttemptProgress(attemptId) {
  try {
    const response = await api.get(`/attempts/${attemptId}/progress`);
    return response.data;
  } catch (error) {
    // Seamless upgrade path for attempts created by an older build that had no access token yet.
    if (error.response?.status === 401) {
      const code = sessionStorage.getItem(`attempt_resume_code_${attemptId}`) || '';
      if (code.length === 6) {
        const recovered = await api.post('/attempts/resume', { code });
        if (Number(recovered.data.attempt_id) === Number(attemptId)) {
          storeAttemptSession(attemptId, recovered.data.access_token, recovered.data.resume_code);
          const retry = await api.get(`/attempts/${attemptId}/progress`);
          return retry.data;
        }
      }
    }
    throw error;
  }
}

export function saveAttemptProgress(attemptId, progress) {
  const key = String(attemptId);
  let queue = saveQueues.get(key);
  if (!queue) {
    queue = { pending: null, running: false, waiters: [] };
    saveQueues.set(key, queue);
  }
  queue.pending = { ...(queue.pending || {}), ...progress };
  const promise = new Promise((resolve, reject) => queue.waiters.push({ resolve, reject }));
  if (!queue.running) drainQueue(attemptId, key, queue);
  return promise;
}

async function drainQueue(attemptId, key, queue) {
  queue.running = true;
  while (queue.pending) {
    const payload = queue.pending;
    const waiters = queue.waiters.splice(0);
    queue.pending = null;
    try {
      const response = await api.patch(`/attempts/${attemptId}/progress`, payload);
      waiters.forEach(({ resolve }) => resolve(response));
    } catch (error) {
      waiters.forEach(({ reject }) => reject(error));
    }
  }
  queue.running = false;
  if (!queue.pending) saveQueues.delete(key);
}

export function attemptRoute(attempt) {
  const base = `/test/${attempt.test_id}/attempt/${attempt.attempt_id}`;
  if (attempt.status === 'completed' || attempt.progress?.current_section === 'completed') return `/result/${attempt.attempt_id}`;
  if (attempt.progress?.current_section === 'writing') return `${base}/writing`;
  if (attempt.progress?.current_section === 'reading') return `${base}/reading`;
  return base;
}

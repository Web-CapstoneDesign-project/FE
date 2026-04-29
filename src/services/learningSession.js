import { request } from './apiClient';
export {
  toApiSubjectCode, toUiSubjectCode, subjectLabel,
  toApiDifficulty,  toUiDifficulty,
  toApiStudyMode,   toUiStudyMode,
} from '../utils/mappings';

export async function listSubjects() {
  return request('/api/subjects', { method: 'GET' });
}

export async function startSession(payload) {
  return request('/api/learning-sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getCurrentProblem(sessionId) {
  return request(`/api/learning-sessions/${sessionId}/current-problem`, {
    method: 'GET',
  });
}

export async function submitAnswer(sessionId, payload) {
  return request(`/api/learning-sessions/${sessionId}/submissions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getNextProblem(sessionId) {
  return request(`/api/learning-sessions/${sessionId}/next`, {
    method: 'POST',
  });
}

export async function finishSession(sessionId) {
  return request(`/api/learning-sessions/${sessionId}/finish`, {
    method: 'POST',
  });
}

export async function getSessionResult(sessionId) {
  return request(`/api/learning-sessions/${sessionId}/result`, {
    method: 'GET',
  });
}

export async function getResumeSession() {
  return request('/api/learning-sessions/resume', {
    method: 'GET',
  });
}

function isResumeApiUnsupported(error) {
  return [404, 405, 501].includes(Number(error?.status));
}

export async function getResumeSessionWithPolicy() {
  try {
    const session = await getResumeSession();
    return {
      session: session || null,
      source: 'api',
      fallbackReason: null,
    };
  } catch (error) {
    if (isResumeApiUnsupported(error)) {
      return {
        session: null,
        source: 'local',
        fallbackReason: 'resume-api-unavailable',
      };
    }

    return {
      session: null,
      source: 'local',
      fallbackReason: 'resume-api-error',
      error,
    };
  }
}

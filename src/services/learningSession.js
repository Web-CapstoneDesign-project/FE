import { request } from './apiClient';
export {
  SUBJECT_DEFINITIONS,
  DIFFICULTY_OPTIONS,
  MODE_OPTIONS,
  toApiSubjectCode, toUiSubjectCode, subjectLabel, enrichSubject, groupSubjects,
  toApiDifficulty,  toUiDifficulty, toDifficultyKey,
  toApiStudyMode,   toUiStudyMode, studyModeLabel,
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

export async function getResumeSessionWithPolicy() {
  try {
    const session = await getResumeSession();
    return {
      session: session || null,
      source: 'api',
      fallbackReason: null,
    };
  } catch (error) {
    return {
      session: null,
      source: 'local',
      fallbackReason: error?.status === 404 ? 'resume-api-unavailable' : 'resume-api-error',
      error,
    };
  }
}

import { request } from './apiClient';

const SUBJECT_TO_API = {
  os: 'OS',
  ds: 'DS',
  db: 'DB',
  OS: 'OS',
  DS: 'DS',
  DB: 'DB',
};

const API_TO_SUBJECT = {
  OS: 'os',
  DS: 'ds',
  DB: 'db',
};

const DIFFICULTY_TO_API = {
  '초급': 'BEGINNER',
  '중급': 'INTERMEDIATE',
  '고급': 'EXPERT',
  BEGINNER: 'BEGINNER',
  INTERMEDIATE: 'INTERMEDIATE',
  EXPERT: 'EXPERT',
};

const API_TO_DIFFICULTY = {
  BEGINNER: '초급',
  INTERMEDIATE: '중급',
  EXPERT: '고급',
};

const MODE_TO_API = {
  quiz: 'QUIZ',
  exam: 'EXAM',
  QUIZ: 'QUIZ',
  EXAM: 'EXAM',
};

const API_TO_MODE = {
  QUIZ: 'quiz',
  EXAM: 'exam',
};

export const toApiSubjectCode = (value) => SUBJECT_TO_API[value] || value;
export const toUiSubjectCode = (value) => API_TO_SUBJECT[value] || value;
export const toApiDifficulty = (value) => DIFFICULTY_TO_API[value] || value;
export const toUiDifficulty = (value) => API_TO_DIFFICULTY[value] || value;
export const toApiStudyMode = (value) => MODE_TO_API[value] || value;
export const toUiStudyMode = (value) => API_TO_MODE[value] || value;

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

// 과목·난이도·학습모드 변환 맵 중앙 관리
// learningSession.js / ReviewNote / JobRecommendation / Home 등에서 중복 선언하던 것을 통합

// ── 과목 ──────────────────────────────────────────────
export const SUBJECT_TO_API = {
  os: 'OS', ds: 'DS', db: 'DB',
  OS: 'OS', DS: 'DS', DB: 'DB',
};

export const SUBJECT_TO_UI = {
  OS: 'os', DS: 'ds', DB: 'db',
};

export const SUBJECT_LABEL = {
  os: '운영체제', ds: '자료구조', db: '데이터베이스',
  OS: '운영체제', DS: '자료구조', DB: '데이터베이스',
};

// ── 난이도 ────────────────────────────────────────────
export const DIFFICULTY_TO_API = {
  '초급': 'BEGINNER', '중급': 'INTERMEDIATE', '고급': 'EXPERT',
  BEGINNER: 'BEGINNER', INTERMEDIATE: 'INTERMEDIATE', EXPERT: 'EXPERT',
};

export const DIFFICULTY_TO_UI = {
  BEGINNER: '초급', INTERMEDIATE: '중급', EXPERT: '고급',
};

// ── 학습 모드 ─────────────────────────────────────────
export const MODE_TO_API = {
  quiz: 'QUIZ', exam: 'EXAM',
  QUIZ: 'QUIZ', EXAM: 'EXAM',
};

export const MODE_TO_UI = {
  QUIZ: 'quiz', EXAM: 'exam',
};

// ── 변환 헬퍼 ─────────────────────────────────────────
export const toApiSubjectCode = (v) => SUBJECT_TO_API[v] || v;
export const toUiSubjectCode  = (v) => SUBJECT_TO_UI[v]  || v;
export const subjectLabel     = (v) => SUBJECT_LABEL[v]  || v;

export const toApiDifficulty  = (v) => DIFFICULTY_TO_API[v] || v;
export const toUiDifficulty   = (v) => DIFFICULTY_TO_UI[v]  || v;

export const toApiStudyMode   = (v) => MODE_TO_API[v] || v;
export const toUiStudyMode    = (v) => MODE_TO_UI[v]  || v;

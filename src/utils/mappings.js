export const SUBJECT_DEFINITIONS = [
  { code: 'OS', ui: 'os', groupCode: 'CS', groupName: 'CS', label: '운영체제', icon: 'lucide:cpu', color: 'blue' },
  { code: 'DS', ui: 'ds', groupCode: 'CS', groupName: 'CS', label: '자료구조', icon: 'lucide:git-branch', color: 'green' },
  { code: 'DB', ui: 'db', groupCode: 'CS', groupName: 'CS', label: '데이터베이스', icon: 'lucide:database', color: 'purple' },
  { code: 'API_INTEGRATION', ui: 'api_integration', groupCode: 'FRONTEND', groupName: 'Frontend', label: 'API 연동', icon: 'lucide:plug', color: 'orange' },
  { code: 'JS_SCSS', ui: 'js_scss', groupCode: 'FRONTEND', groupName: 'Frontend', label: 'JavaScript & SCSS', icon: 'lucide:file-code', color: 'yellow' },
  { code: 'REACT_STATE_HOOKS', ui: 'react_state_hooks', groupCode: 'FRONTEND', groupName: 'Frontend', label: 'React 상태관리/Hook', icon: 'lucide:layers', color: 'cyan' },
  { code: 'API_AND_NETWORK', ui: 'api_and_network', groupCode: 'BACKEND', groupName: 'Backend', label: 'API & 네트워크', icon: 'lucide:network', color: 'red' },
  { code: 'DB_AND_DATA', ui: 'db_and_data', groupCode: 'BACKEND', groupName: 'Backend', label: 'DB 연동/데이터 처리', icon: 'lucide:server', color: 'sky' },
  { code: 'ARCHITECTURE_AND_INFRA', ui: 'architecture_and_infra', groupCode: 'BACKEND', groupName: 'Backend', label: '아키텍처 & 인프라', icon: 'lucide:building', color: 'indigo' },
];

export const SUBJECT_TO_API = SUBJECT_DEFINITIONS.reduce((acc, item) => {
  acc[item.ui] = item.code;
  acc[item.code] = item.code;
  return acc;
}, {});

export const SUBJECT_TO_UI = SUBJECT_DEFINITIONS.reduce((acc, item) => {
  acc[item.code] = item.ui;
  acc[item.ui] = item.ui;
  return acc;
}, {});

export const SUBJECT_LABEL = SUBJECT_DEFINITIONS.reduce((acc, item) => {
  acc[item.code] = item.label;
  acc[item.ui] = item.label;
  return acc;
}, {});

export const SUBJECT_GROUP_LABEL = {
  CS: 'CS',
  FRONTEND: 'Frontend',
  BACKEND: 'Backend',
};

export const DIFFICULTY_OPTIONS = [
  { key: 'easy', api: 'BEGINNER', label: '초급', icon: 'lucide:sprout' },
  { key: 'medium', api: 'INTERMEDIATE', label: '중급', icon: 'lucide:flame' },
  { key: 'hard', api: 'EXPERT', label: '고급', icon: 'lucide:crown' },
];

export const DIFFICULTY_TO_API = {
  easy: 'BEGINNER',
  medium: 'INTERMEDIATE',
  hard: 'EXPERT',
  beginner: 'BEGINNER',
  intermediate: 'INTERMEDIATE',
  expert: 'EXPERT',
  BEGINNER: 'BEGINNER',
  INTERMEDIATE: 'INTERMEDIATE',
  EXPERT: 'EXPERT',
  초급: 'BEGINNER',
  중급: 'INTERMEDIATE',
  고급: 'EXPERT',
};

export const DIFFICULTY_TO_UI = {
  BEGINNER: '초급',
  INTERMEDIATE: '중급',
  EXPERT: '고급',
  easy: '초급',
  medium: '중급',
  hard: '고급',
  초급: '초급',
  중급: '중급',
  고급: '고급',
};

export const DIFFICULTY_TO_KEY = {
  BEGINNER: 'easy',
  INTERMEDIATE: 'medium',
  EXPERT: 'hard',
  easy: 'easy',
  medium: 'medium',
  hard: 'hard',
  초급: 'easy',
  중급: 'medium',
  고급: 'hard',
};

export const MODE_OPTIONS = [
  { key: 'quiz', api: 'QUIZ', label: '퀴즈 모드', icon: 'lucide:zap' },
  { key: 'exam', api: 'EXAM', label: '시험 모드', icon: 'lucide:scroll' },
];

export const MODE_TO_API = {
  quiz: 'QUIZ',
  exam: 'EXAM',
  QUIZ: 'QUIZ',
  EXAM: 'EXAM',
};

export const MODE_TO_UI = {
  QUIZ: 'quiz',
  EXAM: 'exam',
  quiz: 'quiz',
  exam: 'exam',
};

export const MODE_LABEL = {
  QUIZ: '퀴즈 모드',
  EXAM: '시험 모드',
  quiz: '퀴즈 모드',
  exam: '시험 모드',
};

export function toApiSubjectCode(value) {
  if (!value) return value;
  return SUBJECT_TO_API[value] || String(value).toUpperCase();
}

export function toUiSubjectCode(value) {
  if (!value) return value;
  return SUBJECT_TO_UI[value] || String(value).toLowerCase();
}

export function subjectLabel(value) {
  if (!value) return '-';
  const apiCode = toApiSubjectCode(value);
  const uiCode = toUiSubjectCode(value);
  return SUBJECT_LABEL[apiCode] || SUBJECT_LABEL[uiCode] || String(value);
}

export function getSubjectDefinition(value) {
  if (!value) return null;
  const apiCode = toApiSubjectCode(value);
  const uiCode = toUiSubjectCode(value);
  return SUBJECT_DEFINITIONS.find((item) => item.code === apiCode || item.ui === uiCode) || null;
}

export function normalizeSubjectCode(value) {
  const definition = getSubjectDefinition(value);
  if (definition) return definition.ui;
  return value ? String(value).toLowerCase() : 'unknown';
}

export function enrichSubject(subject) {
  const definition = getSubjectDefinition(subject?.code || subject?.subjectCode || subject);
  const code = subject?.code || subject?.subjectCode || definition?.code || toApiSubjectCode(subject);
  const groupCode = subject?.groupCode || definition?.groupCode || 'CS';

  return {
    ...subject,
    code,
    ui: definition?.ui || toUiSubjectCode(code),
    groupCode,
    groupName: SUBJECT_GROUP_LABEL[groupCode] || definition?.groupName || groupCode,
    name: subject?.name || definition?.label || subjectLabel(code),
    icon: definition?.icon || 'lucide:book',
    color: definition?.color || 'blue',
  };
}

export function groupSubjects(subjects = SUBJECT_DEFINITIONS) {
  return subjects.map(enrichSubject).reduce((acc, subject) => {
    const groupCode = subject.groupCode || 'CS';
    if (!acc[groupCode]) {
      acc[groupCode] = {
        groupCode,
        groupName: SUBJECT_GROUP_LABEL[groupCode] || subject.groupName || groupCode,
        subjects: [],
      };
    }
    acc[groupCode].subjects.push(subject);
    return acc;
  }, {});
}

export function toApiDifficulty(value) {
  if (!value) return value;
  return DIFFICULTY_TO_API[value] || String(value).toUpperCase();
}

export function toUiDifficulty(value) {
  if (!value) return value;
  return DIFFICULTY_TO_UI[value] || String(value);
}

export function toDifficultyKey(value) {
  if (!value) return value;
  return DIFFICULTY_TO_KEY[value] || String(value).toLowerCase();
}

export function toApiStudyMode(value) {
  if (!value) return value;
  return MODE_TO_API[value] || String(value).toUpperCase();
}

export function toUiStudyMode(value) {
  if (!value) return value;
  return MODE_TO_UI[value] || String(value).toLowerCase();
}

export function studyModeLabel(value) {
  if (!value) return '-';
  const apiMode = toApiStudyMode(value);
  const uiMode = toUiStudyMode(value);
  return MODE_LABEL[apiMode] || MODE_LABEL[uiMode] || String(value);
}

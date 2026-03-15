const BE_STUDY_HISTORY_KEY = 'be_study_history';
const LEGACY_STUDY_HISTORY_KEY = 'studyHistory';

export const SUBJECT_LABELS = {
  os: '운영체제',
  ds: '자료구조',
  db: '데이터베이스',
};

const SUBJECT_NORMALIZE = {
  os: 'os',
  OS: 'os',
  ds: 'ds',
  DS: 'ds',
  db: 'db',
  DB: 'db',
};

function toDateTimeString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function parseHistory(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeSubject(subject) {
  return SUBJECT_NORMALIZE[subject] || 'db';
}

function normalizeEntry(entry) {
  const subject = normalizeSubject(entry.subject);
  const total = Number(entry.total ?? entry.totalProblemCount ?? 0);
  const correctCount = Number(entry.correctCount ?? 0);
  const wrongCount = Number(entry.wrongCount ?? Math.max(total - correctCount, 0));
  const timestamp = Number(entry.timestamp || Date.now());
  const date = entry.date || toDateTimeString(new Date(timestamp));

  return {
    ...entry,
    subject,
    subjectLabel: SUBJECT_LABELS[subject],
    total,
    correctCount,
    wrongCount,
    date,
    timestamp,
    source: entry.source || 'be-session-result',
  };
}

export function readStudyHistory() {
  const beHistory = parseHistory(localStorage.getItem(BE_STUDY_HISTORY_KEY));
  if (beHistory.length > 0) {
    return beHistory.map(normalizeEntry);
  }

  const legacy = parseHistory(localStorage.getItem(LEGACY_STUDY_HISTORY_KEY));
  return legacy.map(normalizeEntry);
}

export function writeStudyHistory(history) {
  localStorage.setItem(BE_STUDY_HISTORY_KEY, JSON.stringify(history));
}

export function appendStudyHistory(entry) {
  const history = readStudyHistory();
  const normalized = normalizeEntry(entry);

  const filtered = history.filter((item) => {
    if (normalized.sessionId && item.sessionId) {
      return String(item.sessionId) !== String(normalized.sessionId);
    }
    return true;
  });

  filtered.unshift(normalized);
  const trimmed = filtered.slice(0, 200);
  writeStudyHistory(trimmed);
  return trimmed;
}

export function createHistoryEntryFromSessionResult({
  sessionId,
  subject,
  difficulty,
  mode,
  result,
  timestamp = Date.now(),
}) {
  const date = toDateTimeString(new Date(timestamp));
  const normalizedSubject = normalizeSubject(subject);

  return normalizeEntry({
    sessionId,
    subject: normalizedSubject,
    difficulty,
    mode,
    total: Number(result?.totalProblemCount || 0),
    correctCount: Number(result?.correctCount || 0),
    wrongCount: Number(result?.wrongCount || 0),
    averageTime: 0,
    date,
    timestamp,
    source: 'be-session-result',
  });
}

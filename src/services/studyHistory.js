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

function normalizeDateString(value) {
  if (!value || typeof value !== 'string') return null;
  const datePart = value.split(' ')[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return datePart;
  return null;
}

function getTimestampFromEntry(entry) {
  const numericTimestamp = Number(entry.timestamp || 0);
  if (Number.isFinite(numericTimestamp) && numericTimestamp > 0) {
    return numericTimestamp;
  }

  if (typeof entry.date === 'string' && entry.date.trim()) {
    const parsed = new Date(entry.date.replace(' ', 'T'));
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.getTime();
    }
  }

  return Date.now();
}

function normalizeEntry(entry) {
  const subject = normalizeSubject(entry.subject);
  const total = Number(entry.total ?? entry.totalProblemCount ?? 0);
  const correctCount = Number(entry.correctCount ?? 0);
  const wrongCount = Number(entry.wrongCount ?? Math.max(total - correctCount, 0));
  const timestamp = getTimestampFromEntry(entry);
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

export function getHistoryDateKey(entry) {
  const parsedDate = normalizeDateString(entry?.date);
  if (parsedDate) return parsedDate;

  const timestamp = Number(entry?.timestamp || 0);
  if (Number.isFinite(timestamp) && timestamp > 0) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return null;
}

export function getHistoryHour(entry) {
  if (entry?.date && typeof entry.date === 'string') {
    const match = entry.date.match(/(\d{2}):(\d{2})/);
    if (match) {
      const hour = Number(match[1]);
      if (Number.isFinite(hour) && hour >= 0 && hour <= 23) {
        return hour;
      }
    }
  }

  const timestamp = Number(entry?.timestamp || 0);
  if (Number.isFinite(timestamp) && timestamp > 0) {
    return new Date(timestamp).getHours();
  }

  return null;
}

export function calculateStudyStreak(history = readStudyHistory(), maxDays = 365) {
  if (!Array.isArray(history) || history.length === 0) return 0;

  const studyDates = new Set();
  history.forEach((entry) => {
    const dateKey = getHistoryDateKey(entry);
    if (dateKey) studyDates.add(dateKey);
  });

  let streak = 0;
  const today = new Date();
  for (let i = 0; i < maxDays; i += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateKey = `${year}-${month}-${day}`;

    if (studyDates.has(dateKey)) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

export function summarizeStudyHistory(history = readStudyHistory()) {
  const safeHistory = Array.isArray(history) ? history : [];

  const todayDate = new Date();
  const todayKey = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;

  let totalSolved = 0;
  let totalCorrect = 0;
  let todaySolved = 0;
  let totalDuration = 0;
  let durationCount = 0;

  safeHistory.forEach((entry) => {
    const total = Number(entry?.total || 0);
    const correct = Number(entry?.correctCount || 0);

    totalSolved += total;
    totalCorrect += correct;

    const dateKey = getHistoryDateKey(entry);
    if (dateKey === todayKey) {
      todaySolved += total;
    }

    const averageTime = Number(entry?.averageTime);
    if (Number.isFinite(averageTime) && averageTime > 0) {
      totalDuration += averageTime;
      durationCount += 1;
    }
  });

  return {
    totalSolved,
    totalCorrect,
    todaySolved,
    totalWrong: Math.max(totalSolved - totalCorrect, 0),
    correctRate: totalSolved > 0 ? Math.round((totalCorrect / totalSolved) * 100) : 0,
    averageTime: durationCount > 0 ? Math.round(totalDuration / durationCount) : 0,
    streak: calculateStudyStreak(safeHistory),
  };
}

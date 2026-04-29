// 날짜·시간·숫자 포맷 유틸

/**
 * ISO 문자열 또는 타임스탬프를 "N분 전 / N시간 전 / 어제 / N일 전" 형태로 반환
 */
export function formatRelativeTime(value) {
  if (!value) return '';
  const date = typeof value === 'number' ? new Date(value) : new Date(value);
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60)                return '방금 전';
  if (diffSec < 3600)              return `${Math.floor(diffSec / 60)}분 전`;
  if (diffSec < 86400)             return `${Math.floor(diffSec / 3600)}시간 전`;
  if (diffSec < 86400 * 2)         return '어제';
  if (diffSec < 86400 * 7)         return `${Math.floor(diffSec / 86400)}일 전`;
  return formatDate(date);
}

/**
 * Date 또는 ISO 문자열을 "YYYY-MM-DD" 형태로 반환
 */
export function formatDate(value) {
  if (!value) return '';
  const d = typeof value === 'string' ? new Date(value) : value;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * 초(seconds)를 "MM:SS" 또는 "HH:MM:SS" 형태로 반환
 */
export function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return '00:00';
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  if (h > 0) return `${h}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

/**
 * 숫자를 천 단위 콤마 포맷으로 반환 (예: 1234 → "1,234")
 */
export function formatNumber(value) {
  if (value === null || value === undefined) return '0';
  return Number(value).toLocaleString('ko-KR');
}

/**
 * 정확도(0~1 또는 0~100)를 "N%" 형태로 반환
 */
export function formatAccuracy(value) {
  if (value === null || value === undefined) return '0%';
  const pct = value > 1 ? value : Math.round(value * 100);
  return `${pct}%`;
}

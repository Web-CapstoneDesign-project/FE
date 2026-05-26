const DEFAULT_API_BASE_URL = import.meta.env.DEV ? '' : 'https://be-fyho.onrender.com';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, '');

const ACCESS_TOKEN_KEY = 'studyapp_access_token';
const REFRESH_TOKEN_KEY = 'studyapp_refresh_token';

// JWT payload의 exp 클레임을 ms 타임스탬프로 반환. 파싱 실패 시 0 반환
function getTokenExpiryMs(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

// 진행 중인 refresh 요청을 공유해 중복 호출 방지
let refreshPromise = null;

async function ensureFreshToken() {
  const token = getAccessToken();
  if (!token || !getRefreshToken()) return;

  const expiresAt = getTokenExpiryMs(token);
  const isExpiringSoon = expiresAt > 0 && expiresAt - Date.now() < 60_000;
  if (!isExpiringSoon) return;

  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  await refreshPromise;
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

function isAuthErrorStatus(status) {
  return status === 401 || status === 403;
}

function notifyAuthRequired() {
  const throttleKey = 'studyapp_auth_redirect_at';
  const now = Date.now();
  const last = Number(sessionStorage.getItem(throttleKey) || 0);

  if (now - last < 2000) return;

  sessionStorage.setItem(throttleKey, String(now));
  window.dispatchEvent(new CustomEvent('studyapp:auth-required'));

  if (window.location.pathname !== '/auth/login') {
    window.location.assign('/auth/login');
  }
}

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function rawRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  const payload = await parseJsonSafe(response);

  if (!response.ok) {
    const message = payload?.message || `HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.code = payload?.code;
    error.data = payload?.data;
    error.payload = payload;
    throw error;
  }

  return payload;
}

export async function request(path, options = {}, retry = true) {
  if (retry && !path.startsWith('/api/auth/')) {
    await ensureFreshToken();
  }

  const token = getAccessToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const requestOptions = {
    ...options,
    headers,
  };

  try {
    const payload = await rawRequest(path, requestOptions);

    if (payload && typeof payload.success === 'boolean') {
      if (!payload.success) {
        const error = new Error(payload.message || '요청에 실패했습니다.');
        error.code = payload.code;
        error.data = payload.data;
        error.payload = payload;
        throw error;
      }
      return payload.data;
    }

    return payload;
  } catch (error) {
    if (isAuthErrorStatus(error.status) && retry && getRefreshToken()) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return request(path, options, false);
      }

      clearTokens();
      if (token && !path.startsWith('/api/auth/')) {
        notifyAuthRequired();
      }
    }

    if (isAuthErrorStatus(error.status) && token && !path.startsWith('/api/auth/')) {
      clearTokens();
      notifyAuthRequired();
    }

    throw error;
  }
}

export async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  try {
    const payload = await rawRequest('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!payload?.success || !payload?.data?.accessToken) {
      clearTokens();
      return false;
    }

    setTokens(payload.data);
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

export { API_BASE_URL };

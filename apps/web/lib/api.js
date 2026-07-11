const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const REQUEST_TIMEOUT_MS = 20000;
const UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;

export function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

export function setToken(token) {
  localStorage.setItem('auth_token', token);
}

export function clearToken() {
  localStorage.removeItem('auth_token');
}

function parseApiError(text, status) {
  if (!text) return `HTTP ${status}`;
  try {
    const data = JSON.parse(text);
    return data.message || data.error || text;
  } catch {
    return text;
  }
}

export async function api(path, options = {}) {
  const token = getToken();
  const isForm = options.body instanceof FormData;
  const timeoutMs = options.timeoutMs ?? (isForm ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const headers = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(`${API_URL}${path}`, { ...options, headers, signal: controller.signal });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let message = parseApiError(text, res.status);
      let params;
      try {
        const data = JSON.parse(text);
        params = data.params;
      } catch {
        // ignore
      }
      const err = new Error(message);
      if (params) err.params = params;
      throw err;
    }
    if (res.status === 204) return null;
    return res.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(isForm ? 'upload_timeout' : 'request_timeout');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

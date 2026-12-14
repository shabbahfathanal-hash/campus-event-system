const API_BASE = '/api';

export function getAuthToken() {
  return localStorage.getItem('campus_token');
}

export function getAuthUser() {
  const raw = localStorage.getItem('campus_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAuthSession(token, user) {
  localStorage.setItem('campus_token', token);
  localStorage.setItem('campus_user', JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem('campus_token');
  localStorage.removeItem('campus_user');
}

export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, token, isFormData = false } = options;

  const headers = {};
  const authToken = token || getAuthToken();
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const error = new Error(data?.message || 'Terjadi kesalahan pada permintaan.');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

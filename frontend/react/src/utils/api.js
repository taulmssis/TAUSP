import { saveTokens, clearTokens } from './auth';

let refreshPromise = null;

async function doRefresh() {
  const refreshToken = localStorage.getItem('refreshToken');
  const res = await fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) throw new Error('refresh failed');
  const data = await res.json();
  saveTokens(data);
  return data.accessToken;
}

export async function apiFetch(url, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { ...options.headers, Authorization: `Bearer ${token}` };
  let res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    try {
      refreshPromise = refreshPromise || doRefresh().finally(() => { refreshPromise = null; });
      const newToken = await refreshPromise;
      res = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${newToken}` } });
    } catch {
      clearTokens();
      window.location.href = '/'; // or your login route
    }
  }
  return res;
}
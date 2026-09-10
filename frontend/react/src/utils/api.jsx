// src/utils/api.js
import { saveTokens, clearTokens } from './auth';

let refreshPromise = null;

async function doRefresh() {
  const res = await fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'include',
  });

  if (!res.ok) {
    throw new Error('Refresh failed');
  }

  const data = await res.json();
  saveTokens(data);
  return data.accessToken;
}

export async function apiFetch(url, options = {}) {
  // Fixed key name from 'token' to 'accessToken'
  const token = localStorage.getItem('accessToken');

  const headers = {
    ...options.headers,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    try {
      // Reuses parallel refresh promises so multiple failing requests don't spam /auth/refresh
      refreshPromise =
        refreshPromise ||
        doRefresh().finally(() => {
          refreshPromise = null;
        });

      const newToken = await refreshPromise;

      // Retry original request with the new access token
      res = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${newToken}`,
        },
      });
    } catch (err) {
      clearTokens();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
  }

  return res;
}

export function saveTokens({ accessToken, refreshToken, expiresAt, roleName }) {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
  if (expiresAt) localStorage.setItem('expiresAt', expiresAt);
  if (roleName) localStorage.setItem('userRole', roleName.toLowerCase());
}

export function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('expiresAt');
  localStorage.removeItem('userRole');
}

export const getAccessToken = () => {
  return localStorage.getItem('accessToken') || localStorage.getItem('token');
};

export async function logoutUser() {
  const refreshToken = localStorage.getItem('refreshToken');

  try {
    if (refreshToken) {
      // Use direct fetch instead of apiFetch to prevent triggering unnecessary token refresh calls
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    }
  } catch (err) {
    console.warn('Backend logout failed or token expired, proceeding with client cleanup:', err);
  } finally {
    // ALWAYS clear client storage and redirect
    clearTokens();
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }
}

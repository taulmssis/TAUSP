export function saveTokens({ accessToken, expiresAt, roleName }) {
  localStorage.setItem('accessToken', accessToken);
  if (expiresAt) localStorage.setItem('expiresAt', expiresAt);
  if (roleName) localStorage.setItem('userRole', roleName.toLowerCase());
}

export function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken'); // cleans up any stale value from before this change
  localStorage.removeItem('expiresAt');
  localStorage.removeItem('userRole');
}

export const getAccessToken = () => {
  return localStorage.getItem('accessToken') || localStorage.getItem('token');
};

export async function logoutUser() {
  try {
    // Cookie is sent automatically by the browser — nothing to read or pass here anymore.
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch (err) {
    console.warn('Backend logout failed or token expired, proceeding with client cleanup:', err);
  } finally {
    clearTokens();
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }
}
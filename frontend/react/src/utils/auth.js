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

export function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export function getUserRoleFromToken() {
  const token = localStorage.getItem('accessToken');
  if (!token) return null;
  const decoded = parseJwt(token);
  // Returns role claims from JWT payload (e.g. decoded.role or decoded.roleName)
  return decoded?.role || decoded?.roleName || localStorage.getItem('userRole');
}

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
  if (!decoded) return localStorage.getItem('userRole');

  // Full .NET claim URI or standard 'role' key
  const roleUri = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role';
  return (
    decoded[roleUri] ||
    decoded.role ||
    decoded.roleName ||
    localStorage.getItem('userRole')
  );
}

export function getUserIdFromToken() {
  const token = localStorage.getItem('accessToken');
  if (!token) return null;

  const decoded = parseJwt(token);
  if (!decoded) return null;

  const nameIdentifier =
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

  const value =
    decoded[nameIdentifier] ??
    decoded.nameid ??
    decoded.sub ??
    decoded.userId;

  return value != null ? Number(value) : null;
}

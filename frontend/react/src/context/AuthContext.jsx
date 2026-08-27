// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { clearTokens } from '../utils/auth';
import { getUserRoleFromToken } from '../utils/jwt';

const AuthContext = createContext(null);

// "me" endpoint differs per role - no self-service endpoint exists for Admin.
const ME_ENDPOINT_BY_ROLE = {
  student: '/api/students/me/profile',
  teacher: '/api/instructors/me/profile',
  instructor: '/api/instructors/me/profile',
  coordinator: '/api/instructors/me/profile',
  departmenthead: '/api/instructors/me/profile',
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  async function loadUser() {
    const hasToken = !!localStorage.getItem('accessToken');
    if (!hasToken) {
      setLoading(false);
      return; // Not logged in — stop execution early.
    }

    const role = (getUserRoleFromToken() || '').toLowerCase();
    const endpoint = ME_ENDPOINT_BY_ROLE[role];

    // No matching "me" endpoint for this role (e.g. Admin) - skip API call to avoid 401 loops.
    if (!endpoint) {
      setCurrentUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await apiFetch(endpoint, { method: 'GET' });

      if (!response.ok) {
        // The server was reachable and definitively could not resolve this
        // session to a real account (expired/invalid token, or the underlying
        // person/student/instructor row no longer exists in the database).
        // Leaving the app "logged in" with a blank Topbar/Profile in that
        // case is worse than sending the user back to the login page, so
        // treat every non-OK response here as a sign-out - not just 401.
        const text = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status}: ${text}`);
      }

      const data = await response.json();
      setCurrentUser(data);
    } catch (error) {
      console.error('Failed to load current user:', error);
      clearTokens();
      setCurrentUser(null);
      navigate('/login');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, setCurrentUser, loading, refetchUser: loadUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

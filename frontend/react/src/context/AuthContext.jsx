import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { clearTokens } from '../utils/auth';
import { getUserRoleFromToken } from '../utils/jwt';

const AuthContext = createContext(null);

// "me" endpoint differs per role - no self-service endpoint exists for Admin.
const ME_ENDPOINT_BY_ROLE = {
  student: '/api/students/me',
  instructor: '/api/instructors/me',
  departmenthead: '/api/instructors/me',
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  async function loadUser() {
<<<<<<< Updated upstream
    const role = (getUserRoleFromToken() || '').toLowerCase();
    const endpoint = ME_ENDPOINT_BY_ROLE[role];
=======
      const hasToken = !!localStorage.getItem('accessToken');
      if (!hasToken) {
          setLoading(false);
          return; // nothing to load — not logged in, and nothing to redirect either
      }

    try {
      // Which "me" endpoint to call depends on role: instructors and department heads
      // read their own profile from InstructorMeController, everyone else (students) from
      // StudentMeController. This used to always call /api/students/me, which 403'd for
      // every non-student role.
      const role = (getUserRoleFromToken() || localStorage.getItem('userRole') || 'student').toLowerCase();
      const isInstructorRole =
        role === 'teacher' || role === 'instructor' || role === 'coordinator' || role === 'departmenthead';
      const endpoint = isInstructorRole ? '/api/instructors/me/profile' : '/api/students/me/profile';

      const response = await apiFetch(endpoint, {
        method: 'GET',
      });
>>>>>>> Stashed changes

    // No matching "me" endpoint for this role (e.g. Admin) - nothing to load, not an error.
    if (!endpoint) {
      setCurrentUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await apiFetch(endpoint, { method: 'GET' });

      if (response.status === 401) {
        throw new Error('UNAUTHORIZED');
      }

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`HTTP ${response.status}: ${text}`);
      }

      const data = await response.json();
      setCurrentUser(data);
    } catch (error) {
<<<<<<< Updated upstream
      console.error('Failed to load user:', error);

      // Only a real auth failure should force logout - a non-401 error here
      // shouldn't kick the user out just because this fetch had trouble.
      if (error.message === 'UNAUTHORIZED') {
=======
      console.error('Failed to load current user:', error);

      // If token is invalid or expired, force logout & redirect
      if (error.message === 'UNAUTHORIZED' || error.message.includes('401')) {
>>>>>>> Stashed changes
        clearTokens();
        setCurrentUser(null);
        navigate('/login');
      }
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

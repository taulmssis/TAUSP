// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { clearTokens } from '../utils/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  async function loadUser() {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setCurrentUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await apiFetch('/api/students/me', {
        method: 'GET',
      });

      if (response.status === 401 || response.status === 403) {
        throw new Error('UNAUTHORIZED');
      }

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`HTTP ${response.status}: ${text}`);
      }

      const data = await response.json();
      setCurrentUser(data);
    } catch (error) {
      console.error('Failed to load student:', error);
      
      // If token is invalid or expired, force logout & redirect
      if (error.message === 'UNAUTHORIZED' || error.message.includes('401')) {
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

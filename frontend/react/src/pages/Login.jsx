import React, { useState } from 'react';
import { saveTokens } from '../utils/auth';
import { useAuth } from '../context/AuthContext';

export default function Login({ setActivePage, setUserRole }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const { refetchUser } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          email: username.trim(), // Supports backends expecting either key
          password: password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setErrorMsg(data.message || 'Invalid username or password.');
        return;
      }

      // Save tokens using uniform keys
      saveTokens(data);

      // AuthContext only loads the session once, on initial app mount, before
      // any token exists - it never learns about this login on its own. Without
      // this, App.jsx's top-level guard still sees currentUser === null right
      // after navigating and bounces straight back to /login (this is exactly
      // why Admin worked - it's explicitly exempted from that check - while
      // every other role appeared to "fail" despite the login succeeding).
      await refetchUser();

      // Extract role with fallback for 'role' or 'roleName'
      const role = String(data.roleName || data.role || '').trim().toLowerCase();

      // Normalize role state and perform dynamic routing
      if (role === 'instructor' || role === 'teacher') {
        if (setUserRole) setUserRole('teacher');
        setActivePage('MyCoursesT');
      } else if (role === 'coordinator' || role === 'departmenthead') {
        if (setUserRole) setUserRole('coordinator');
        setActivePage('MyCoursesC');
      } else if (role === 'admin') {
        if (setUserRole) setUserRole('admin');
        setActivePage('UserManagementA');
      } else {
        if (setUserRole) setUserRole('student');
        setActivePage('home');
      }
    } catch (error) {
      console.error('Login error:', error);
      setErrorMsg('Could not connect to the server.');
    }
  };

  return (
    <div className="login-page">
      <div className="card-container">
        <header className="head-container">
          <a href="https://tau.edu.az/az" target="_blank" rel="noreferrer">
            <img className="portal-logo" src="/assets/TAU.png" alt="TAU Logo" />
          </a>
          <h3 className="portal-title">Türkiye-Azerbaijan University Portal</h3>
        </header>

        <div className="container">
          {errorMsg && (
            <div
              style={{
                background: '#f8d7da',
                color: '#721c24',
                padding: '10px 12px',
                borderRadius: '6px',
                fontSize: '0.82rem',
                marginBottom: '16px',
                border: '1px solid #f5c6cb',
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Username or Email"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrorMsg('');
                e.target.setCustomValidity('');
              }}
              onInvalid={(e) =>
                e.target.setCustomValidity('Please fill out this field.')
              }
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMsg('');
                e.target.setCustomValidity('');
              }}
              onInvalid={(e) =>
                e.target.setCustomValidity('Please fill out this field.')
              }
              required
            />

            <button type="submit" className="login-btn">
              Login
            </button>
          </form>

          <div className="footer-link">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setActivePage('ForgotPass');
              }}
            >
              Forgot password?
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
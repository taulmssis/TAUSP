import React, { useState } from 'react';

export default function Login({ setActivePage, setUserRole }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      const response = await fetch('http://localhost:5056/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username.trim(),
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMsg(data.message || 'Invalid username or password.');
        return;
      }

      // Save authentication data
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('role', data.roleName);
      localStorage.setItem('expiresAt', data.expiresAt);

      const role = String(data.roleName).trim().toLowerCase();

      // Redirect based on role
      switch (role) {
        case 'student':
          setUserRole('student');
          setActivePage('home');
          break;

        case 'instructor':
          setUserRole('teacher');
          setActivePage('MyCoursesT');
          break;

        case 'departmentHead':
          setUserRole('departmentHead');
          setActivePage('home');
          break;

        case 'admin':
          setUserRole('admin');
          setActivePage('home');
          break;

        default:
          setErrorMsg('Unknown user role.');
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
          <a
            href="https://tau.edu.az/az"
            target="_blank"
            rel="noreferrer"
          >
            <img
              className="portal-logo"
              src="/assets/TAU.png"
              alt="TAU Logo"
            />
          </a>

          <h3 className="portal-title">
            Türkiye-Azerbaijan University Portal
          </h3>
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
                border: '1px solid #f5c6cb'
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Username"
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

            <input type="submit" value="Login" />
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
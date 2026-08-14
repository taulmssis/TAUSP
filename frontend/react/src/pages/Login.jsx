import React, { useState } from 'react';

export default function Login({ setActivePage, setUserRole }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false); // Helps disable button while waiting

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      // 1. Send request to backend server
      const response = await fetch('http://localhost:5000/api/login', {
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

      // 2. Handle Backend Response
      if (!response.ok) {
        // Backend sent an error status (e.g. 400, 401, 500)
        setErrorMsg(data.message || 'Invalid username or password.');
        setIsLoading(false);
        return;
      }

      // 3. Process Success Data from Backend
      // Save token if backend uses JWT authentication
      if (data.token) {
        localStorage.setItem('token', data.token);
      }

      // Update role based on what the BACKEND tells us (not client-side guessing)
      if (data.role === 'student') {
        if (setUserRole) setUserRole('student');
        setActivePage('home');
      } else if (data.role === 'teacher') {
        if (setUserRole) setUserRole('teacher');
        setActivePage('MyCoursesT');
      } else {
        setErrorMsg('Unknown role assigned to user.');
      }

    } catch (error) {
      // Handles network errors (e.g., backend server is offline)
      console.error('Login error:', error);
      setErrorMsg('Unable to connect to server. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="card-container">
        <header className="head-container">
          <a href="https://tau.edu.az/az" target="_blank" rel="noreferrer">
            <img className="portal-logo" src="/assets/TAU.png" alt="TAU Logo" />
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
              onInvalid={(e) => e.target.setCustomValidity('Please fill out this field.')}
              required
              disabled={isLoading}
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
              onInvalid={(e) => e.target.setCustomValidity('Please fill out this field.')}
              required
              disabled={isLoading}
            />

            <input 
              type="submit" 
              value={isLoading ? 'Logging in...' : 'Login'} 
              disabled={isLoading}
            />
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

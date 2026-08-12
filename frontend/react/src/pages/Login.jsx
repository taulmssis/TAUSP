import React, { useState } from 'react';

export default function Login({ setActivePage, setUserRole }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/Auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMsg(data.message || 'Login failed. Invalid credentials.');
        setLoading(false);
        return;
      }

      if (data.token) {
        localStorage.setItem('token', data.token);
      }

      if (setUserRole) setUserRole('student');
      setActivePage('home');

    } catch (error) {
      setErrorMsg('Server connection failed. Is the backend server running?');
    } finally {
      setLoading(false);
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
            />
            
            <input 
              type="submit" 
              value={loading ? "Logging in..." : "Login"} 
              disabled={loading}
            />
          </form>

          <div className="footer-link">
            <a href="https://youtu.be/_cb0KAHdP4E?si=PVsCIF3HNCKm8QmU" target="_blank" rel="noreferrer">
              Forgot password?
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

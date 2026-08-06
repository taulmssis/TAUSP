import React, { useState } from 'react';

export default function Login({ setActivePage }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // Frontend-only redirect simulation: navigate to dashboard on submit
    setActivePage('dashboard');
  };

  return (
    <div className="login-page">
      <div className="card-container">
        <header className="head-container">
          <a href="https://tau.edu.az/az" target="_blank" rel="noreferrer">
            <img className="portal-logo" src="/assets/tau-logo.png" alt="TAU Logo" />
          </a>

          <h3 className="portal-title">
            Türkiye-Azerbaijan University Portal
          </h3>
        </header>

        <div className="container">
          <form onSubmit={handleSubmit}>
            <input 
              type="text" 
              placeholder="Username" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
            />
            <input 
              type="password" 
              placeholder="Password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
            />
            <input type="submit" value="Login" />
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
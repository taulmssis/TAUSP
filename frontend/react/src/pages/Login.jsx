import React, { useState } from 'react';

export default function Login({ setActivePage }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();

    // Frontend-only redirect simulation: navigate to d̶a̶s̶h̶b̶o̶a̶r̶d̶  home on submit
    setActivePage('home');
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
          <form onSubmit={handleSubmit}>
            <input 
              type="text" 
              placeholder="Username" 
              value={username} 
              onChange={(e) => {
                setUsername(e.target.value);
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
                e.target.setCustomValidity('');
              }} 
              onInvalid={(e) => e.target.setCustomValidity('Please fill out this field.')}
              required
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

<<<<<<< Updated upstream
=======
//GITHUB PREV VERSION

>>>>>>> Stashed changes
import React, { useState } from 'react';

export default function Login({ setActivePage, setUserRole }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUsername = username.trim().toLowerCase();
    const defaultPassword = 'tau';

    // 1. Password Verification
    if (password !== defaultPassword) {
      setErrorMsg('Invalid password. Please try again.');
      return;
<<<<<<< Updated upstream
    }

    // 2. Role-based Routing based on Username Prefix
    if (cleanUsername.startsWith('u')) {
      if (setUserRole) setUserRole('student');
      setActivePage('home');
    } else if (cleanUsername.startsWith('t')) {
      if (setUserRole) setUserRole('teacher');
      setActivePage('HomeT');
    } else {
      setErrorMsg('Invalid username format.');
=======
>>>>>>> Stashed changes
    }

    // Fake token so ProtectedRoute lets us through (dev-only, not pushed)
    localStorage.setItem('accessToken', 'fake-dev-token');

    // 2. Role-based Routing based on Username Prefix
    if (cleanUsername.startsWith('u')) {
      if (setUserRole) setUserRole('student');
      setActivePage('home');
    } else if (cleanUsername.startsWith('t')) {
      if (setUserRole) setUserRole('teacher');
      setActivePage('MyCoursesT');
    } 

      else if (cleanUsername.startsWith('c')) {
        if (setUserRole) setUserRole('coordinator');
        setActivePage('MyCoursesC');
      }
      else if (cleanUsername.startsWith('a')) {
        if (setUserRole) setUserRole('admin');
        setActivePage('UserManagementA');
      }
      else {
      setErrorMsg('Invalid username format.');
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
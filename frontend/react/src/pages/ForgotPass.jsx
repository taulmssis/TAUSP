[ForgotPass]
import React from 'react';

export default function ForgotPass({ setActivePage }) {
  return (
    <div className="login-page">
      <div className="card-container">
        <header className="head-container">
          <a href="https://tau.edu.az/az" target="_blank" rel="noreferrer">
            <img className="portal-logo" src="/assets/TAU.png" alt="TAU Logo" />
          </a>
          <h3 className="portal-title">Türkiye-Azerbaijan University Portal</h3>
        </header>

        <div className="container" style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '0.9rem', color: '#555', marginBottom: '16px', lineHeight: '1.5' }}>
            This is a retired student-project demonstration. Real password recovery and account support are not available.
          </p>

          <div 
            style={{
              background: '#f8f9fa',
              border: '1px solid #e0e0e0',
              borderRadius: '8px',
              padding: '12px 16px',
              marginBottom: '20px',
              fontWeight: '600',
              color: '#333',
              fontSize: '0.95rem'
            }}
          >
            <span>Local demonstration only</span>
          </div>

          <p style={{ fontSize: '0.8rem', color: '#777', marginBottom: '20px' }}>
            For a local fictional account, ask the person who initialized the demo database. Do not share real student or staff IDs, passwords, or other personal data.
          </p>

          <div className="footer-link">
            <a 
              href="#" 
              onClick={(e) => {
                e.preventDefault();
                setActivePage('login');
              }}
            >
              ← Back to Login
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
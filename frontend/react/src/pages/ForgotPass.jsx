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
            To reset your password or recover your account access, please send an email to our support team:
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
            <a 
              href="mailto:support@tau.edu.az" 
              style={{ color: '#0056b3', textDecoration: 'none' }}
            >
              support@tau.edu.az
            </a>
          </div>

          <p style={{ fontSize: '0.8rem', color: '#777', marginBottom: '20px' }}>
            Include your full name, student/teacher ID number, and a detailed description of your issue in the message.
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
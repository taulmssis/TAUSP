import React from 'react';

export default function ProfilePageA({ setActivePage }) {
  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <h2 style={{ margin: '0 0 16px', fontSize: '1.3rem', color: '#212529' }}>Admin Profile</h2>

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', padding: '20px', maxWidth: '480px' }}>
        <div style={{ marginBottom: '10px' }}><strong>Username:</strong> admin</div>
        <div style={{ marginBottom: '10px' }}><strong>Role:</strong> Admin</div>
        <div style={{ marginBottom: '16px' }}><strong>Email:</strong> admin@tau.edu.az</div>

        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('ChangePasswordPageA');
          }}
        >
          Change Password
        </a>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { apiFetch } from '../utils/api';

export default function ChangePasswordPage({ setActivePage }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Visibility toggles
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Status states
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // --- FRONTEND VALIDATIONS ---
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    const hasNumber = /\d/.test(newPassword);
    const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);

    if (!hasNumber || !hasSpecialChar) {
      setError('New password must contain at least one number and one special character.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    // --- BACKEND API REQUEST ---
    setLoading(true);

    try {
      const response = await apiFetch('/api/Auth/change-password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          oldPassword: currentPassword,
          newPassword: newPassword
        })
      });

      let data = null;
      const contentType = response.headers.get('content-type');

      if (contentType?.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        throw new Error(
          data?.errorMessage ||
          data?.message ||
          data?.title ||
          'Failed to update password.'
        );
      }

      if (data === true || response.ok) {
        setSuccess('Password updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        throw new Error('Password update failed.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while communicating with the server.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    if (setActivePage) setActivePage('profile');
  };

  return (
    <div className="content">
      {/* SUCCESS ALERT */}
      {success && (
        <div className="alert-success">
          <i className="fa-solid fa-circle-check"></i>
          <span>{success}</span>
        </div>
      )}

      <div className="welcome">
        <h1>Change Password</h1>
        <p>Update your account security details.</p>
      </div>

      <div className="info-section" style={{ maxWidth: '500px' }}>
        {error && (
          <div style={{ color: 'var(--accent-red)', marginBottom: '12px', fontWeight: '500' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Current Password Field */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>Current Password</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showCurrent ? 'text' : 'password'}
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  e.target.setCustomValidity('');
                }}
                onInvalid={(e) => e.target.setCustomValidity('Please fill out this field.')}
                required
                disabled={loading}
                style={{ width: '100%', padding: '10px 40px 10px 10px', borderRadius: '6px', border: '1px solid #ccc' }}
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                disabled={loading}
                style={{
                  position: 'absolute', right: '10px', background: 'none',
                  border: 'none', cursor: 'pointer', color: '#666', fontSize: '0.9rem'
                }}
              >
                <i className={`fa-solid ${showCurrent ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          {/* New Password Field */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>New Password</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showNew ? 'text' : 'password'}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  e.target.setCustomValidity('');
                }}
                onInvalid={(e) => e.target.setCustomValidity('Please fill out this field.')}
                required
                disabled={loading}
                style={{ width: '100%', padding: '10px 40px 10px 10px', borderRadius: '6px', border: '1px solid #ccc' }}
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                disabled={loading}
                style={{
                  position: 'absolute', right: '10px', background: 'none',
                  border: 'none', cursor: 'pointer', color: '#666', fontSize: '0.9rem'
                }}
              >
                <i className={`fa-solid ${showNew ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          {/* Confirm New Password Field */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>Confirm New Password</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showConfirm ? 'text' : 'password'}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  e.target.setCustomValidity('');
                }}
                onInvalid={(e) => e.target.setCustomValidity('Please fill out this field.')}
                required
                disabled={loading}
                style={{ width: '100%', padding: '10px 40px 10px 10px', borderRadius: '6px', border: '1px solid #ccc' }}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                disabled={loading}
                style={{
                  position: 'absolute', right: '10px', background: 'none',
                  border: 'none', cursor: 'pointer', color: '#666', fontSize: '0.9rem'
                }}
              >
                <i className={`fa-solid ${showConfirm ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px 20px',
                background: loading ? '#999' : 'var(--accent-red, #645067)',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontWeight: '600'
              }}
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
            
            <button
              type="button"
              disabled={loading}
              onClick={handleCancel}
              style={{
                padding: '10px 20px',
                background: '#ccc',
                border: 'none',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

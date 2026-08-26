import React, { useState } from 'react';
import { getAccessToken } from '../utils/auth';

export default function ChangePasswordPageC({ setActivePage }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Visibility toggles for each field
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Client-side validations
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    const hasNumber = /\d/.test(newPassword);
    const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);

    if (!hasNumber || !hasSpecialChar) {
      setError('New password must contain at least one numerical and one special character.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match!');
      return;
    }

    setLoading(true);

    try {
      const token = getAccessToken();
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update password.');
      }

      setSuccess('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message || 'An error occurred while changing your password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content">
      {/* SUCCESS ALERT */}
      {success && (
        <div className="alert-success">
          <i className="fa-solid fa-circle-check"></i>
          {success}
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
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>
              Current Password
            </label>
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
                style={{
                  width: '100%',
                  padding: '10px 40px 10px 10px',
                  borderRadius: '6px',
                  border: '1px solid #ccc',
                }}
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                disabled={loading}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#666',
                  fontSize: '0.9rem',
                }}
              >
                <i className={`fa-solid ${showCurrent ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          {/* New Password Field */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>
              New Password
            </label>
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
                style={{
                  width: '100%',
                  padding: '10px 40px 10px 10px',
                  borderRadius: '6px',
                  border: '1px solid #ccc',
                }}
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                disabled={loading}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#666',
                  fontSize: '0.9rem',
                }}
              >
                <i className={`fa-solid ${showNew ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          {/* Confirm New Password Field */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>
              Confirm New Password
            </label>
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
                style={{
                  width: '100%',
                  padding: '10px 40px 10px 10px',
                  borderRadius: '6px',
                  border: '1px solid #ccc',
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                disabled={loading}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#666',
                  fontSize: '0.9rem',
                }}
              >
                <i className={`fa-solid ${showConfirm ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px 20px',
                background: loading ? '#9a889d' : '#645067',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontWeight: '600',
              }}
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setError('');
                setSuccess('');
                setShowCurrent(false);
                setShowNew(false);
                setShowConfirm(false);

                setActivePage('ProfilePageC');
              }}
              style={{
                padding: '10px 20px',
                background: '#ccc',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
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

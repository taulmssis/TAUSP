import { apiFetch } from '../utils/api';
import React, { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';


export default function ChangePasswordPageA({ setActivePage }) {
  const { t } = useLanguage();
  const errorText = useApiError();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

    const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 8) {
      setError(t('password.errTooShort'));
      return;
    }

    const hasNumber = /\d/.test(newPassword);
    const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);

    if (!hasNumber || !hasSpecialChar) {
      setError(t('password.errComplexity'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t('password.errMismatch'));
      return;
    }

    try {
      const res = await apiFetch('/api/auth/change-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword: currentPassword, newPassword }),
      });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      setSuccess(t('password.success'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message || t('password.updateFailed'));
    }
  };

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <h2 style={{ margin: '0 0 16px', fontSize: '1.3rem', color: '#212529' }}>{t('password.title')}</h2>

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', padding: '20px', maxWidth: '400px' }}>
        {error && <div style={{ color: '#d9534f', marginBottom: '12px' }}>{error}</div>}
        {success && <div style={{ color: '#2b8a3e', marginBottom: '12px' }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '4px' }}>{t('password.current')}</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '4px' }}>{t('password.new')}</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '4px' }}>{t('password.confirm')}</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
            <button
              type="submit"
              style={{ padding: '8px 16px', background: '#645067', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              {t('password.update')}
            </button>
            <button
              type="button"
              onClick={() => setActivePage('ProfilePageA')}
              style={{ padding: '8px 16px', background: '#ccc', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

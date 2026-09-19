import React from 'react';
import { parseJwt } from '../utils/jwt';
import { useLanguage } from '../i18n/LanguageContext';
import { enumLabel } from '../i18n/enumLabel';

export default function ProfilePageA({ setActivePage }) {
  const { t } = useLanguage();
  const token = localStorage.getItem('accessToken');
  const decoded = token ? parseJwt(token) : null;
  const username = decoded?.name || decoded?.unique_name || '—';
  const role = decoded?.role || 'Admin';

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <h2 style={{ margin: '0 0 16px', fontSize: '1.3rem', color: '#212529' }}>{t('profile.title')}</h2>

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', padding: '20px', maxWidth: '480px' }}>
        <div style={{ marginBottom: '10px' }}><strong>{t('profile.username')}</strong> {username}</div>
        <div style={{ marginBottom: '16px' }}><strong>{t('profile.role')}</strong> {enumLabel(t, 'role', role)}</div>

        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('ChangePasswordPageA');
          }}
        >
          {t('profile.changePassword')}
        </a>
      </div>
    </div>
  );
}
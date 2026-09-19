import React, { useState } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';
import { useAnnouncements } from '../utils/useAnnouncements';
import AnnouncementComposer from '../components/AnnouncementComposer';

// Wording differs from the shared utils/time.js helper ("5 minutes ago"), so this page keeps its own copy.
function formatRelativeTime(t, dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return t('announcements.time.justNow');
  const minutes = Math.floor(diffInSeconds / 60);
  if (minutes < 60) return t('announcements.time.minutesAgo', { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('announcements.time.hoursAgo', { count: hours });
  const days = Math.floor(hours / 24);
  return t('announcements.time.daysAgo', { count: days });
}

export default function AnnouncementsPageA() {
  const { t } = useLanguage();
  const errorText = useApiError();
  const { announcements, loading, error, reload } = useAnnouncements();
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Shows the audience scope the way the server sent it in English; only the display text is localized.
  const scopeLabel = (scope) => {
    if (scope === 'All') return t('announcements.scope.All');
    if (scope === 'Department') return t('announcements.scope.Department');
    if (scope === 'Section') return t('announcements.scope.Section');
    return scope;
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('announcements.confirmDelete'))) return;
    try {
      const res = await apiFetch(`/api/announcements/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await errorText(res));
      reload();
    } catch (err) {
      alert(t('announcements.deleteFailed', { reason: err.message }));
    }
  };

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <style>{`
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>{t('announcements.title')}</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowCreateModal(true)}>
          {t('announcements.post')}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        {t('announcements.subtitle')}
      </p>

      {loading && <p>{t('announcements.loading')}</p>}
      {error && <p style={{ color: 'red' }}>{t('announcements.loadError', { error })}</p>}
      {!loading && !error && announcements.length === 0 && <p style={{ color: '#6c757d' }}>{t('announcements.empty')}</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {announcements.map((item) => (
          <div
            key={item.id}
            style={{
              padding: '16px',
              borderRadius: '6px',
              border: '1px solid #e0e0e0',
              backgroundColor: '#ffffff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', color: '#333', margin: 0 }}>{item.title}</h3>
                <span style={{ fontSize: '0.75rem', color: '#888' }}>
                  {scopeLabel(item.audienceScope)} · {formatRelativeTime(t, item.createdAt)}
                </span>
              </div>
              <button
                className="db-btn"
                style={{ background: '#d9534f', color: '#fff' }}
                onClick={() => handleDelete(item.id)}
              >
                {t('common.delete')}
              </button>
            </div>
            <p style={{ fontSize: '0.88rem', color: '#555', margin: 0 }}>{item.content}</p>
          </div>
        ))}
      </div>

      {showCreateModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', width: '420px' }}>
            <h3 style={{ marginTop: 0 }}>{t('announcements.createTitle')}</h3>
            <AnnouncementComposer
              onPosted={() => {
                setShowCreateModal(false);
                reload();
              }}
              onCancel={() => setShowCreateModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

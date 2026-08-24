import React from 'react';
import { useAnnouncements } from '../utils/useAnnouncements';
import { formatRelativeTime, isRecent } from '../utils/time';

export default function NotificationsPage({ title = "Notifications", subtitle }) {
  const { announcements, loading, error } = useAnnouncements();

  // Default subtitle fallback based on title/role
  const defaultSubtitle = subtitle || (
    title.toLowerCase().includes('instructor') || title.toLowerCase().includes('coordinator')
      ? "Track student submissions, course changes, and faculty updates."
      : "Stay updated with your latest academic announcements and alerts."
  );

  return (
    <main className="content full-width">
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <h1>{title}</h1>
        <p>{defaultSubtitle}</p>
      </div>

      {loading && <p>Loading notifications...</p>}
      {error && <p style={{ color: 'red' }}>Couldn't load notifications: {error}</p>}

      {!loading && !error && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {announcements.length === 0 ? (
            <p>No notifications yet.</p>
          ) : (
            announcements.map((item) => {
              const recent = isRecent(item.createdAt);
              return (
                <div
                  key={item.id}
                  style={{
                    padding: '16px',
                    borderRadius: '6px',
                    border: '1px solid #e0e0e0',
                    backgroundColor: recent ? '#fdf7fe' : '#ffffff',
                    borderLeft: recent ? '4px solid #645067' : '1px solid #e0e0e0',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <h3 style={{ fontSize: '1rem', color: '#333', margin: 0 }}>{item.title}</h3>
                    <span style={{ fontSize: '0.78rem', color: '#888' }}>{formatRelativeTime(item.createdAt)}</span>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: '#555', margin: 0 }}>{item.content}</p>
                </div>
              );
            })
          )}
        </div>
      )}
    </main>
  );
}

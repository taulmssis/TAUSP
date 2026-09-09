import React, { useState } from 'react';
import { useAnnouncements } from '../utils/useAnnouncements';
import AnnouncementComposer from '../components/AnnouncementComposer';

// Helper function to format relative timestamps
function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  const minutes = Math.floor(diffInSeconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export default function NotificationsPageT() {
  const { announcements, loading, error, reload } = useAnnouncements();
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <main className="content full-width">
      <div
        className="page-header"
        style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <div>
          <h1>Instructor Notifications & Announcements</h1>
          <p>Track student submissions, course changes, and faculty updates.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          style={{ padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}
        >
          + Post Announcement
        </button>
      </div>

      {loading && <p>Loading notifications...</p>}
      {error && <p style={{ color: 'red' }}>Error loading data: {error}</p>}

      {!loading && !error && announcements.length === 0 && (
        <p>No notifications available.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {announcements.map((item) => (
          <div
            key={item.id || item.ID}
            style={{
              padding: '16px',
              borderRadius: '6px',
              border: '1px solid #e0e0e0',
              backgroundColor: '#ffffff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <h3 style={{ fontSize: '1rem', color: '#333', margin: 0 }}>
                {item.title || item.Title}
              </h3>
              <span style={{ fontSize: '0.78rem', color: '#888' }}>
                {formatRelativeTime(item.createdAt || item.CreatedAt)}
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', color: '#555', margin: 0 }}>
              {item.content || item.Content}
            </p>
          </div>
        ))}
      </div>

      {showCreateModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', width: '400px' }}>
            <h3 style={{ marginTop: 0 }}>Create Announcement</h3>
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
    </main>
  );
}

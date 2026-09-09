import React, { useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncements } from '../utils/useAnnouncements';
import AnnouncementComposer from '../components/AnnouncementComposer';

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

export default function AnnouncementsPageA() {
  const { announcements, loading, error, reload } = useAnnouncements();
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      const res = await apiFetch(`/api/announcements/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      reload();
    } catch (err) {
      alert(`Could not delete announcement: ${err.message}`);
    }
  };

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <style>{`
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Announcements</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowCreateModal(true)}>
          + Post Announcement
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        Post to everyone, a single department, or a single section - and manage what's already posted.
      </p>

      {loading && <p>Loading announcements...</p>}
      {error && <p style={{ color: 'red' }}>Error loading data: {error}</p>}
      {!loading && !error && announcements.length === 0 && <p style={{ color: '#6c757d' }}>No announcements yet.</p>}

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
                  {item.audienceScope} · {formatRelativeTime(item.createdAt)}
                </span>
              </div>
              <button
                className="db-btn"
                style={{ background: '#d9534f', color: '#fff' }}
                onClick={() => handleDelete(item.id)}
              >
                Delete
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
    </div>
  );
}

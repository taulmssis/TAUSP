import React, { useState } from 'react';
import { useAnnouncements } from '../utils/useAnnouncements';
import '../pages/NotificationsPage.css';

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
  const [openItem, setOpenItem] = useState(null);

  return (
    <main className="content full-width">
      <div
        className="page-header"
        style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with the latest announcements and course information.</p>
        </div>

      </div>

      {loading && <p>Loading notifications...</p>}
      {error && <p style={{ color: 'red' }}>Error loading data: {error}</p>}

      {!loading && !error && announcements.length === 0 && (
        <p>No notifications available.</p>
      )}

      <div className="np-list">
        {announcements.map((item) => (
          <button
            key={item.id || item.ID}
            type="button"
            onClick={() => setOpenItem(item)}
            className="np-item np-item-read"
          >
            <div className="np-item-top">
              <h3 className="np-item-title">
                {item.title || item.Title}
              </h3>

              <span className="np-item-time">
                {formatRelativeTime(item.createdAt || item.CreatedAt)}
              </span>
            </div>

            <p className="np-item-content">
              {item.content || item.Content}
            </p>
          </button>
        ))}
      </div>
      {openItem && (
        <div
          className="np-modal-overlay"
          onClick={() => setOpenItem(null)}
        >
          <div
            className="np-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="np-modal-header">
              <h2 className="np-modal-title">
                {openItem.title || openItem.Title}
              </h2>

              <button
                type="button"
                onClick={() => setOpenItem(null)}
                aria-label="Close"
                className="np-modal-close"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="np-modal-meta">
              {(openItem.authorName || openItem.AuthorName) &&
                (openItem.authorName || openItem.AuthorName) !== 'Admin' && (
                  <span className="np-modal-meta-item">
                    <i className="fa-solid fa-user"></i>
                    {openItem.authorName || openItem.AuthorName}
                  </span>
                )}

              <span className="np-modal-meta-item">
                <i className="fa-solid fa-bullhorn"></i>
                {openItem.scopeLabel || openItem.ScopeLabel || '—'}
              </span>

              <span className="np-modal-meta-item">
                <i className="fa-solid fa-clock"></i>
                {formatRelativeTime(
                  openItem.createdAt || openItem.CreatedAt
                )}
              </span>
            </div>

            <hr className="np-modal-divider" />

            <p className="np-modal-content">
              {openItem.content || openItem.Content}
            </p>
          </div>
        </div>
      )}
      
    </main>
  );
}

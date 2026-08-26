import React, { useState, useEffect, useRef } from 'react';
import { clearTokens } from '../utils/auth';
import { useAuth } from '../context/AuthContext';
import { useAnnouncements } from '../utils/useAnnouncements';

export default function TopbarC({ setActivePage }) {
  const { currentUser: coordinator, loading } = useAuth();
  const { announcements, error: announcementsError } = useAnnouncements();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const topbarRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (topbarRef.current && !topbarRef.current.contains(event.target)) {
        setIsNotifOpen(false);
        setIsProfileOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Display name
  const displayName = loading
    ? 'Loading...'
    : coordinator
      ? `${coordinator.firstName} ${coordinator.lastName}`
      : 'Unknown Coordinator';

  // Initials
  const initials = coordinator
    ? `${coordinator.firstName?.[0] ?? ''}${coordinator.lastName?.[0] ?? ''}`.toUpperCase()
    : '--';

  // Format creation timestamp
  const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const diffInMinutes = Math.floor((new Date() - new Date(dateString)) / 60000);
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  return (
    <header className="topbar" ref={topbarRef}>
      {/* LEFT SIDE: Logo redirects to MyCoursesC */}
      <div className="topbar-left">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('MyCoursesC');
          }}
        >
          <img src="/assets/tau-logo.png" alt="TAU Logo" className="logo" />
        </a>
      </div>

      {/* RIGHT SIDE: Notifications and Profile Dropdowns */}
      <div className="topbar-right">
        {/* Notification Dropdown */}
        <div className="dropdown notification-dropdown">
          <i
            className="fa-solid fa-bell not"
            role="button"
            onClick={() => {
              setIsNotifOpen(!isNotifOpen);
              setIsProfileOpen(false);
            }}
          ></i>

          {announcements.length > 0 && (
            <span className="notification-badge">{announcements.length}</span>
          )}

          {isNotifOpen && (
            <div className="custom-dropdown-menu notification-menu">
              <div className="dropdown-header">Announcements</div>

              <div className="dropdown-divider" />

              {announcementsError && (
                <div style={{ padding: '8px 12px', color: 'red', fontSize: '0.85rem' }}>
                  Failed to load notifications.
                </div>
              )}

              {!announcementsError && announcements.length === 0 && (
                <div style={{ padding: '8px 12px', fontSize: '0.85rem', color: '#666' }}>
                  No announcements yet.
                </div>
              )}

              {!announcementsError &&
                announcements.slice(0, 3).map((item, index) => (
                  <React.Fragment key={item.id || index}>
                    <a
                      className="notification-item"
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setIsNotifOpen(false);
                        setActivePage('NotificationsC');
                      }}
                    >
                      <div className="notification-title">{item.title}</div>
                      <div className="notification-text">{item.content}</div>
                      <span className="notification-time">
                        {formatTimeAgo(item.createdAt)}
                      </span>
                    </a>
                    <div className="dropdown-divider" />
                  </React.Fragment>
                ))}

              <a
                className="notification-item view-all"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setIsNotifOpen(false);
                  setActivePage('NotificationsC');
                }}
                style={{
                  textAlign: 'center',
                  fontWeight: 'bold',
                  color: '#645067',
                }}
              >
                View All Notifications
              </a>
            </div>
          )}
        </div>

        {/* Coordinator Name */}
        <span className="user-name">{displayName}</span>

        {/* Initials */}
        <div className="profile-circle">{initials}</div>

        {/* Profile dropdown */}
        <div className="dropdown">
          <button
            className="dropdown-toggle-btn"
            type="button"
            onClick={() => {
              setIsProfileOpen(!isProfileOpen);
              setIsNotifOpen(false);
            }}
          >
            ▼
          </button>

          {isProfileOpen && (
            <div className="custom-dropdown-menu profile-menu">
              <a
                className="dropdown-item"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setIsProfileOpen(false);
                  setActivePage('ProfilePageC');
                }}
              >
                Profile
              </a>

              <div className="dropdown-divider" />

              <a
                className="dropdown-item"
                href="#"
                onClick={async (e) => {
                  e.preventDefault();
                  setIsProfileOpen(false);
                  const refreshToken = localStorage.getItem('refreshToken');
                  try {
                    await fetch('/api/auth/logout', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ refreshToken }),
                    });
                  } catch {}
                  clearTokens();
                  setActivePage('login');
                }}
              >
                Log Out
              </a>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

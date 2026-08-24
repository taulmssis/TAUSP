import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAnnouncements } from '../utils/useAnnouncements';
import { formatRelativeTime, isRecent } from '../utils/time';

// Backend has no separate "Coordinator" role/table — DepartmentHead is the
// closest match, so this reuses /api/instructors/me (see AuthContext).
export default function TopbarC({ setActivePage }) {
  const { currentUser: coordinator, loading } = useAuth();
  const { announcements } = useAnnouncements();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const topbarRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (topbarRef.current && !topbarRef.current.contains(event.target)) {
        setIsNotifOpen(false);
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayName = loading
    ? 'Loading...'
    : coordinator
      ? `${coordinator.firstName} ${coordinator.lastName}`
      : 'Unknown Coordinator';

  const initials = coordinator
    ? `${coordinator.firstName?.[0] ?? ''}${coordinator.lastName?.[0] ?? ''}`
    : '--';

  const recentCount = announcements.filter((a) => isRecent(a.createdAt)).length;
  const preview = announcements.slice(0, 3);

  return (
    <header className="topbar" ref={topbarRef}>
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

      <div className="topbar-right">
        <div className="dropdown notification-dropdown">
          <i
            className="fa-solid fa-bell not"
            role="button"
            onClick={() => {
              setIsNotifOpen(!isNotifOpen);
              setIsProfileOpen(false);
            }}
          ></i>
          {recentCount > 0 && (
            <span className="notification-badge">{recentCount}</span>
          )}

          {isNotifOpen && (
          <div className="custom-dropdown-menu notification-menu">
            <div className="dropdown-header">Instructor Alerts</div>
            <div className="dropdown-divider" />

            {preview.length === 0 && (
              <div className="notification-item" style={{ color: '#888' }}>
                No notifications yet.
              </div>
            )}

            {preview.map((item) => (
              <React.Fragment key={item.id}>
                <a
                  className="notification-item"
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsNotifOpen(false);
                    setActivePage('NotificationsPageC');
                  }}
                >
                  <div className="notification-title">{item.title}</div>
                  <div className="notification-text">{item.content}</div>
                  <span className="notification-time">{formatRelativeTime(item.createdAt)}</span>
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
                setActivePage('NotificationsPageC');
              }}
              style={{ textAlign: 'center', fontWeight: 'bold', color: '#645067' }}
            >
              View All Notifications
            </a>
          </div>
        )}
        </div>

        <span className="user-name">{displayName}</span>
        <div className="profile-circle">{initials}</div>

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
                onClick={(e) => {
                  e.preventDefault();
                  setIsProfileOpen(false);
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

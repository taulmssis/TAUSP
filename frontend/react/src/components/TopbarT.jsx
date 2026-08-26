import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAnnouncements } from '../utils/useAnnouncements';
import { isRecent, formatRelativeTime } from '../utils/time';

export default function TopbarT({ setActivePage }) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const topbarRef = useRef(null);
  const { currentUser } = useAuth();
  const { announcements, error: announcementsError } = useAnnouncements();

  const recentCount = announcements.filter((a) => isRecent(a.createdAt)).length;
  const fullName = currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Instructor';
  const initials = currentUser
    ? `${(currentUser.firstName || '')[0] || ''}${(currentUser.lastName || '')[0] || ''}`.toUpperCase()
    : '';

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

  return (
    <header className="topbar" ref={topbarRef}>
      <div className="topbar-left">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('MyCoursesT');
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
          {recentCount > 0 && <span className="notification-badge">{recentCount}</span>}

          {isNotifOpen && (
            <div className="custom-dropdown-menu notification-menu">
              <div className="dropdown-header">Faculty Notifications</div>
              <div className="dropdown-divider" />
              {announcementsError && (
                <p style={{ padding: '10px', fontSize: '0.8rem' }}>Couldn't load announcements.</p>
              )}
              {!announcementsError && announcements.length === 0 && (
                <p style={{ padding: '10px', fontSize: '0.8rem' }}>No announcements yet.</p>
              )}
              {!announcementsError &&
                announcements.slice(0, 5).map((a) => (
                  <a key={a.id} className="notification-item" href="#" onClick={(e) => e.preventDefault()}>
                    <div className="notification-title">{a.title}</div>
                    <div className="notification-text">{a.content}</div>
                    <span className="notification-time">{formatRelativeTime(a.createdAt)}</span>
                  </a>
                ))}
            </div>
          )}
        </div>

        <span className="user-name">{fullName}</span>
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
                  setActivePage('ProfilePageT');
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

import React, { useState, useEffect, useRef } from 'react';
import { logoutUser } from '../utils/auth';
import { useAuth } from '../context/AuthContext';
import { useAnnouncements } from '../utils/useAnnouncements';
import { formatRelativeTime, isRecent } from '../utils/time';

export default function Topbar({ setActivePage }) {
  const { currentUser: student, loading } = useAuth();
  const { announcements } = useAnnouncements();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const recentCount = announcements.filter((a) => isRecent(a.createdAt)).length;
  const previewAnnouncements = announcements.slice(0, 3);

  const topbarRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        topbarRef.current &&
        !topbarRef.current.contains(event.target)
      ) {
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
    : student
      ? `${student.firstName} ${student.lastName}`
      : 'Unknown Student';

  // Initials
  const initials = student
    ? `${student.firstName?.[0] ?? ''}${student.lastName?.[0] ?? ''}`
    : '--';

  return (
    <header className="topbar" ref={topbarRef}>

      {/* LEFT SIDE: Logo redirects to Home */}
      <div className="topbar-left">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('home');
          }}
        >
          <img
            src="/assets/tau-logo.png"
            alt="TAU Logo"
            className="logo"
          />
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

          {recentCount > 0 && <span className="notification-badge">{recentCount}</span>}

          {isNotifOpen && (
            <div className="custom-dropdown-menu notification-menu">

              <div className="dropdown-header">
                Notifications
              </div>

              <div className="dropdown-divider" />

              {previewAnnouncements.length === 0 ? (
                <div className="notification-item" style={{ color: '#888' }}>
                  No notifications yet.
                </div>
              ) : (
                previewAnnouncements.map((item, i) => (
                  <React.Fragment key={item.id}>
                    <a
                      className="notification-item"
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setIsNotifOpen(false);
                        setActivePage('Notifications');
                      }}
                    >
                      <div className="notification-title">
                        {item.title}
                      </div>

                      <div className="notification-text">
                        {item.content}
                      </div>

                      <span className="notification-time">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </a>

                    {i < previewAnnouncements.length - 1 && <div className="dropdown-divider" />}
                  </React.Fragment>
                ))
              )}

              <div className="dropdown-divider" />

              <a
                className="notification-item view-all"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setIsNotifOpen(false);
                  setActivePage('Notifications');
                }}
                style={{
                  textAlign: 'center',
                  fontWeight: 'bold',
                  color: '#645067'
                }}
              >
                View All Notifications
              </a>

            </div>
          )}

        </div>

        {/* Student name */}
        <span className="user-name">
          {displayName}
        </span>

        {/* Initials */}
        <div className="profile-circle">
          {initials}
        </div>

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
                  setActivePage('profile');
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
                  logoutUser();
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

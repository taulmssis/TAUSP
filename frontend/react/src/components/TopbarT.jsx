import React, { useState, useEffect, useRef } from 'react';
import { logoutUser } from '../utils/auth';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import StaffTopbarSearch from './StaffTopbarSearch';

export default function TopbarT({ setActivePage }) {
  const { currentUser: instructor, loading } = useAuth();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const topbarRef = useRef(null);

  const displayName = loading
    ? 'Loading...'
    : instructor
      ? `${instructor.firstName} ${instructor.lastName}`
      : 'Instructor';

  const initials = instructor
    ? `${(instructor.firstName || '')[0] || ''}${(instructor.lastName || '')[0] || ''}`.toUpperCase()
    : '--';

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
            setActivePage('HomePageT');
          }}
        >
          <img src="/assets/tau-logo.png" alt="TAU Logo" className="logo" />
        </a>
      </div>

      <StaffTopbarSearch role="instructor" setActivePage={setActivePage} />

      <div className="topbar-right">
        <NotificationBell
          open={isNotifOpen}
          onToggle={() => {
            setIsNotifOpen(!isNotifOpen);
            setIsProfileOpen(false);
          }}
          onClose={() => setIsNotifOpen(false)}
          setActivePage={setActivePage}
          notificationsPage="NotificationsT"
        />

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

import React, { useState, useEffect, useRef } from 'react';
import { logoutUser } from '../utils/auth';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import StaffTopbarSearch from './StaffTopbarSearch';

export default function TopbarC({ setActivePage }) {
  const { currentUser: coordinator, loading } = useAuth();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const topbarRef = useRef(null);

  const displayName = loading
    ? 'Loading...'
    : coordinator
      ? `${coordinator.firstName} ${coordinator.lastName}`
      : 'Coordinator';

  const initials = coordinator
    ? `${(coordinator.firstName || '')[0] || ''}${(coordinator.lastName || '')[0] || ''}`.toUpperCase()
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
            setActivePage('HomePageC');
          }}
        >
          <img src="/assets/tau-logo.png" alt="TAU Logo" className="logo" />
        </a>
      </div>

      <StaffTopbarSearch role="coordinator" setActivePage={setActivePage} />

      <div className="topbar-right">
        {/* The old bell sent 'NotificationsC', but the route table only knows
            'NotificationsPageC' - every "View All" click fell through to the
            default '/dashboard' (a student route). */}
        <NotificationBell
          open={isNotifOpen}
          onToggle={() => {
            setIsNotifOpen(!isNotifOpen);
            setIsProfileOpen(false);
          }}
          onClose={() => setIsNotifOpen(false)}
          setActivePage={setActivePage}
          notificationsPage="NotificationsPageC"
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

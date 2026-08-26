import React, { useState, useRef, useEffect } from 'react';
import { logoutUser } from '../utils/auth';

export default function TopbarA({ setActivePage }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const topbarRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (topbarRef.current && !topbarRef.current.contains(event.target)) {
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
            setActivePage('UserManagementA');
          }}
        >
          <img src="/assets/tau-logo.png" alt="TAU Logo" className="logo" />
        </a>
      </div>

      <div className="topbar-right">
        <span className="user-name">ADMIN</span>
        <div className="profile-circle">AD</div>

        <div className="dropdown">
          <button
            className="dropdown-toggle-btn"
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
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
                  setActivePage('ChangePasswordPageA');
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

import React, { useState, useEffect, useRef } from 'react';

export default function Topbar({ setActivePage }) {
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
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
          <span className="notification-badge">2</span>

          {isNotifOpen && (
            <div className="custom-dropdown-menu notification-menu">
              <div className="dropdown-header">Notifications</div>
              <div className="dropdown-divider" />
              <a className="notification-item" href="#" onClick={(e) => e.preventDefault()}>
                <div className="notification-title">System Maintenance</div>
                <div className="notification-text">Scheduled maintenance tonight at 00:00.</div>
                <span className="notification-time">10m ago</span>
              </a>
              <a className="notification-item" href="#" onClick={(e) => e.preventDefault()}>
                <div className="notification-title">New Course Added</div>
                <div className="notification-text">You have been enrolled in Example 1.</div>
                <span className="notification-time">1h ago</span>
              </a>
            </div>
          )}
        </div>

        <span className="user-name">NAME SURNAME</span>
        <div className="profile-circle">NS</div>

        {/* Profile / Account Dropdown */}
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
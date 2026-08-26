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
    <header className="topbar" ref={topbarRef} style={{ position: 'relative', zIndex: 1000 }}>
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
        <div className="dropdown notification-dropdown" style={{ position: 'relative' }}>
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
            <div className="custom-dropdown-menu notification-menu" style={{ zIndex: 1050 }}>
              <div className="dropdown-header">Notifications</div>
              <div className="dropdown-divider" />
              
              {/* Notification 1 */}
              <a 
                className="notification-item" 
                href="#" 
                onClick={(e) => {
                  e.preventDefault();
                  setIsNotifOpen(false);
                  setActivePage('Notifications');
                }}
              >
                <div className="notification-title">Assignment Deadline Extended</div>
                <div className="notification-text">CNGB 111 Homework 2 deadline updated.</div>
                <span className="notification-time">10m ago</span>
              </a>

              <div className="dropdown-divider" />

              {/* Notification 2 */}
              <a 
                className="notification-item" 
                href="#" 
                onClick={(e) => {
                  e.preventDefault();
                  setIsNotifOpen(false);
                  setActivePage('Notifications');
                }}
              >
                <div className="notification-title">Exam Schedule Announced</div>
                <div className="notification-text">Midterm exam schedule for Fall 2026 is now available.</div>
                <span className="notification-time">2h ago</span>
              </a>

              <div className="dropdown-divider" />
              
              {/* View All Option */}
              <a 
                className="notification-item view-all" 
                href="#" 
                onClick={(e) => {
                  e.preventDefault();
                  setIsNotifOpen(false);
                  setActivePage('Notifications');
                }}
                style={{ textAlign: 'center', fontWeight: 'bold', color: '#645067' }}
              >
                View All Notifications
              </a>
            </div>
          )}

        </div>

        <span className="user-name">NAME SURNAME</span>
        <div className="profile-circle">NS</div>

        {/* Profile / Account Dropdown */}
        <div className="dropdown" style={{ position: 'relative' }}>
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
            <div className="custom-dropdown-menu profile-menu" style={{ zIndex: 1050 }}>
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
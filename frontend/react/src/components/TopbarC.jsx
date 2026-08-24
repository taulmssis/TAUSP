import React, { useState, useEffect, useRef } from 'react';

export default function TopbarC({ setActivePage }) {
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
          <span className="notification-badge">2</span>

          {isNotifOpen && (
          <div className="custom-dropdown-menu notification-menu">
            <div className="dropdown-header">Instructor Alerts</div>
            <div className="dropdown-divider" />
            
            <a 
              className="notification-item" 
              href="#" 
              onClick={(e) => {
                e.preventDefault();
                setIsNotifOpen(false);
                setActivePage('NotificationsT');
              }}
            >
              <div className="notification-title">Assignment Submissions Ready</div>
              <div className="notification-text">38 students submitted CNGB 111 HW2.</div>
              <span className="notification-time">15m ago</span>
            </a>

            <div className="dropdown-divider" />

            <a 
              className="notification-item" 
              href="#" 
              onClick={(e) => {
                e.preventDefault();
                setIsNotifOpen(false);
                setActivePage('NotificationsT');
              }}
            >
              <div className="notification-title">Course Enrollment Update</div>
              <div className="notification-text">2 new students added to MATH 101.</div>
              <span className="notification-time">3h ago</span>
            </a>

            <div className="dropdown-divider" />
            
            <a 
              className="notification-item view-all" 
              href="#" 
              onClick={(e) => {
                e.preventDefault();
                setIsNotifOpen(false);
                setActivePage('NotificationsT');
              }}
              style={{ textAlign: 'center', fontWeight: 'bold', color: '#645067' }}
            >
              View All Notifications
            </a>
          </div>
        )}
        </div>

        <span className="user-name">COORDINATOR NAME</span>
        <div className="profile-circle">CN</div>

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
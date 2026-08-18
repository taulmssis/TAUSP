<<<<<<< HEAD
import React, { useState, useEffect, useRef } from 'react';

export default function TopbarT({ setActivePage }) {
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
          <span className="notification-badge">2</span>

          {isNotifOpen && (
            <div className="custom-dropdown-menu notification-menu">
              <div className="dropdown-header">Faculty Notifications</div>
              <div className="dropdown-divider" />
              <a className="notification-item" href="#" onClick={(e) => e.preventDefault()}>
                <div className="notification-title">Grade Submission</div>
                <div className="notification-text">Midterm grade entry closes Friday.</div>
                <span className="notification-time">10m ago</span>
              </a>
            </div>
          )}
        </div>

        <span className="user-name">INSTRUCTOR NAME</span>
        <div className="profile-circle">IN</div>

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
=======
import React, { useState, useEffect, useRef } from 'react';

export default function TopbarT({ setActivePage }) {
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
          <span className="notification-badge">2</span>

          {isNotifOpen && (
            <div className="custom-dropdown-menu notification-menu">
              <div className="dropdown-header">Faculty Notifications</div>
              <div className="dropdown-divider" />
              <a className="notification-item" href="#" onClick={(e) => e.preventDefault()}>
                <div className="notification-title">Grade Submission</div>
                <div className="notification-text">Midterm grade entry closes Friday.</div>
                <span className="notification-time">10m ago</span>
              </a>
            </div>
          )}
        </div>

        <span className="user-name">INSTRUCTOR NAME</span>
        <div className="profile-circle">IN</div>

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
                onClick={(e) => e.preventDefault()}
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
>>>>>>> dea53bbe83055833831138ed44fcd2a7b6d5977a
}
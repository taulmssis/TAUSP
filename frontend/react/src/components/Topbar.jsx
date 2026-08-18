import React, { useState, useEffect, useRef } from 'react';

export default function Topbar({ setActivePage }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const topbarRef = useRef(null);

  // Fetch current user from backend
  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      setError('No token found. Please log in.');
      setLoading(false);
      return;
    }

    fetch('/api/students/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error(
            `Error ${res.status}: Failed to fetch personal info`
          );
        }

        return res.json();
      })
      .then((data) => {
        setUser(data);
      })
      .catch((err) => {
        console.error('Fetch personal info error:', err);
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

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

  // Generate initials for profile circle
  const getInitials = (firstName, lastName) => {
    const firstInitial = firstName?.charAt(0) || '';
    const lastInitial = lastName?.charAt(0) || '';

    return (firstInitial + lastInitial).toUpperCase() || 'U';
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('expiresAt');

    setUser(null);
    setIsProfileOpen(false);
    setActivePage('login');
  };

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

          <span className="notification-badge">2</span>

          {isNotifOpen && (
            <div className="custom-dropdown-menu notification-menu">

              <div className="dropdown-header">
                Notifications {/*Hardcoded for now*/}
              </div>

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
                <div className="notification-title">
                  Assignment Deadline Extended
                </div>

                <div className="notification-text">
                  CNGB 111 Homework 2 deadline updated.
                </div>

                <span className="notification-time">
                  10m ago
                </span>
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
                <div className="notification-title">
                  Exam Schedule Announced
                </div>

                <div className="notification-text">
                  Midterm exam schedule for Fall 2026 is now available.
                </div>

                <span className="notification-time">
                  2h ago
                </span>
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

        {/* User Name */}
        <span className="user-name">
          {loading
            ? 'Loading...'
            : error
              ? 'User'
              : `${user?.firstName || ''} ${user?.lastName || ''}`
          }
        </span>

        {/* Profile Circle */}
        <div className="profile-circle">
          {getInitials(
            user?.firstName,
            user?.lastName
          )}
        </div>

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
                  handleLogout();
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

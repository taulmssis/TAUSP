import React, { useState, useEffect, useRef } from 'react';
import { clearTokens } from '../utils/auth';
import { apiFetch } from '../utils/api';

export default function Topbar({ setActivePage }) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const topbarRef = useRef(null);

  // Fetch student information
useEffect(() => {
  async function loadStudent() {
    try {

      const response = await apiFetch('/api/students/me', {
        method: 'GET'
      });

      console.log('Student API status:', response.status);

      const text = await response.text();

      console.log('Student API response:', text);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${text}`);
      }

      const data = JSON.parse(text);

      console.log('Student loaded:', data);

      setStudent(data);
    } catch (error) {
      console.error('Failed to load student:', error);
    } finally {
      setLoading(false);
    }
  }

  loadStudent();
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

          <span className="notification-badge">2</span>

          {isNotifOpen && (
            <div className="custom-dropdown-menu notification-menu">

              <div className="dropdown-header">
                Notifications
              </div>

              <div className="dropdown-divider" />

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
                onClick={async (e) => {
                  e.preventDefault();
                  setIsProfileOpen(false);
                  const refreshToken = localStorage.getItem('refreshToken');
                  try {
                    await fetch('/api/auth/logout', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ refreshToken }),
                    });
                  } catch {}
                  clearTokens();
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
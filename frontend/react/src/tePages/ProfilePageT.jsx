import React from 'react';
import { useAuth } from '../context/AuthContext';
// NOTE: kept this file's existing `profile-*` / `badge-*` classes as-is - they're
// defined in the shared global index.css (already theme-variable-based, using
// var(--card-bg) etc.) and reused by the student PersonalInfoPage.jsx, so this
// page was already visually consistent with the rest of the app.

export default function ProfilePageT({ setActivePage }) {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="content full-width profile-content">
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="content full-width profile-content">
        <p>Couldn't load your profile.</p>
      </div>
    );
  }

  const initials = `${currentUser.firstName?.[0] ?? ''}${currentUser.lastName?.[0] ?? ''}`.toUpperCase() || '--';

  return (
    <div className="content full-width profile-content">
      {/* Faculty Profile Header */}
      <div className="profile-header">
        {/* No photo-upload feature exists yet, so this shows the instructor's
            initials (same recipe as the sidebar avatar) instead of a generic
            stock placeholder photo. */}
        <div className="profile-photo profile-avatar-initials" aria-label="Instructor Profile">
          {initials}
        </div>
        <div className="profile-identity">
          <h1>{currentUser.firstName} {currentUser.lastName}</h1>
          <p className="student-id">Instructor ID: {currentUser.instructorId}</p>

          <div className="institution-badges">
            <span className="badge badge-hacettepe">{currentUser.departmentName}</span>
          </div>

          <div className="profile-meta">
            <div>
              <strong>Email:</strong> {currentUser.universityEmail || 'N/A'}
            </div>
            <div>
              <strong>Phone:</strong> {currentUser.phone || 'N/A'}
            </div>
            <div>
              <strong>Department:</strong> {currentUser.departmentName}
            </div>
          </div>
        </div>

        <a
          href="#"
          className="edit-profile-link"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('ChangePasswordT');
          }}
        >
          Change Password
        </a>
      </div>
    </div>
  );
}

import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePageC({ setActivePage }) {
  const { currentUser: coordinator, loading } = useAuth();

  if (loading) {
    return (
      <div className="content full-width profile-content">
        <p style={{ padding: '20px', textAlign: 'center' }}>Loading profile...</p>
      </div>
    );
  }

  if (!coordinator) {
    return (
      <div className="content full-width profile-content">
        <p style={{ padding: '20px', textAlign: 'center' }}>Couldn't load your profile.</p>
      </div>
    );
  }

  const fullName = `${coordinator.firstName} ${coordinator.lastName}`;
  const initials = `${coordinator.firstName?.[0] ?? ''}${coordinator.lastName?.[0] ?? ''}`.toUpperCase() || '--';

  return (
    <div className="content full-width profile-content">
      {/* Faculty Profile Header */}
      <div className="profile-header">
        {/* No photo-upload feature exists yet, so this shows the coordinator's
            initials (same recipe as the sidebar avatar) instead of a generic
            stock placeholder photo. */}
        <div className="profile-photo profile-avatar-initials" aria-label="Coordinator Profile">
          {initials}
        </div>
        <div className="profile-identity">
          <h1>{fullName}</h1>
          <p className="student-id">Instructor ID: {coordinator.instructorId}</p>

          <div className="institution-badges">
            <span className="badge badge-hacettepe">{coordinator.departmentName}</span>
            <span className="badge badge-metu">Coordinator</span>
          </div>

          <div className="profile-meta">
            <div>
              <strong>Email:</strong> {coordinator.universityEmail || 'N/A'}
            </div>
            <div>
              <strong>Phone:</strong> {coordinator.phone || 'N/A'}
            </div>
            <div>
              <strong>Department:</strong> {coordinator.departmentName || 'N/A'}
            </div>
          </div>
        </div>

        <a
          href="#"
          className="edit-profile-link"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('ChangePasswordPageC');
          }}
        >
          Change Password
        </a>
      </div>
    </div>
  );
}

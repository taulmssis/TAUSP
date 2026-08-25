import React from 'react';
import { useAuth } from '../context/AuthContext';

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

  return (
    <div className="content full-width profile-content">
      {/* Faculty Profile Header */}
      <div className="profile-header">
        <img
          src="/src/assets/inst-avatar.png"
          alt="Instructor Profile"
          className="profile-photo"
        />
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

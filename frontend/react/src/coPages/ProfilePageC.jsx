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

  const fullName = coordinator
    ? `${coordinator.title ? coordinator.title + ' ' : ''}${coordinator.firstName} ${coordinator.lastName}`
    : 'Unknown Coordinator';

  return (
    <div className="content full-width profile-content">
      {/* Faculty Profile Header */}
      <div className="profile-header">
        <img
          src={coordinator?.avatarUrl || "/assets/head-avatar.png"}
          alt="Coordinator Profile"
          className="profile-photo"
        />
        <div className="profile-identity">
          <h1>{fullName}</h1>
          <p className="student-id">
            Faculty ID: {coordinator?.facultyId || coordinator?.id || 'N/A'}
          </p>

          <div className="institution-badges">
            <span className="badge badge-hacettepe">
              {coordinator?.department || 'Computer Engineering'}
            </span>
            <span className="badge badge-metu">
              {coordinator?.role || 'Coordinator'}
            </span>
            {coordinator?.academicRank && (
              <span className="badge badge-itu">{coordinator.academicRank}</span>
            )}
          </div>

          <div className="profile-meta">
            <div>
              <strong>Email:</strong> {coordinator?.email || 'N/A'}
            </div>
            <div>
              <strong>Office:</strong> {coordinator?.office || 'N/A'}
            </div>
            <div>
              <strong>Office Hours:</strong> {coordinator?.officeHours || 'N/A'}
            </div>
            <div>
              <strong>Department:</strong> {coordinator?.department || 'N/A'}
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

      {/* Instructor Academic Info Sections */}
      <div className="info-section">
        <h3>Academic & Teaching Profile</h3>

        <div className="info-row">
          <span>Title / Academic Rank</span>
          <span>{coordinator?.academicRank || coordinator?.title || 'N/A'}</span>
        </div>
        <div className="info-row">
          <span>Primary Department</span>
          <span>{coordinator?.department || 'N/A'}</span>
        </div>
        <div className="info-row">
          <span>Research Interests</span>
          <span>
            {Array.isArray(coordinator?.researchInterests)
              ? coordinator.researchInterests.join(', ')
              : coordinator?.researchInterests || 'N/A'}
          </span>
        </div>
        <div className="info-row">
          <span>Assigned Courses</span>
          <span>
            {Array.isArray(coordinator?.assignedCourses)
              ? coordinator.assignedCourses.join(', ')
              : coordinator?.assignedCourses || 'N/A'}
          </span>
        </div>
      </div>
    </div>
  );
}

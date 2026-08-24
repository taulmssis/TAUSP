import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage({ activePage, setActivePage, role = 'student' }) {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <div className="loading-container">Loading profile...</div>;
  }

  const isFaculty = role === 'instructor' || role === 'coordinator';

  // --- Determine Profile Identity Details ---
  let fullName = 'Unknown User';
  if (currentUser?.firstName) {
    fullName = `${currentUser.firstName} ${currentUser.lastName}`;
  } else if (role === 'coordinator') {
    fullName = 'Prof. Dr. Saul Goodman';
  } else if (role === 'instructor') {
    fullName = 'Prof. Dr. Name Surname';
  } else {
    fullName = 'Unknown Student';
  }

  let email = '—';
  if (currentUser?.universityEmail) {
    email = currentUser.universityEmail.toLowerCase();
  } else if (currentUser?.firstName) {
    email = `${currentUser.firstName}.${currentUser.lastName}@${isFaculty ? 'tau.edu.az' : 'student.tau.edu.az'}`.toLowerCase();
  } else if (role === 'coordinator') {
    email = 'sogoodman@tau.edu.az';
  } else if (role === 'instructor') {
    email = 'namesurname@tau.edu.az';
  }

  let avatarSrc = '/assets/profile.jpeg';
  if (role === 'coordinator') avatarSrc = '/src/assets/head-avatar.png';
  if (role === 'instructor') avatarSrc = '/src/assets/inst-avatar.png';

  const department = currentUser?.departmentName || (role === 'coordinator' ? 'Skibidi Engineering' : 'Computer Engineering');

  return (
    <main className={`content full-width profile-content ${isFaculty ? 'faculty-view' : ''}`}>
      <section className="profile-header">
        <img
          src={avatarSrc}
          alt={`${role} Profile`}
          className="profile-photo"
        />

        <div className="profile-identity">
          <h1>{fullName}</h1>
          {isFaculty && <p className="student-id">Faculty ID: {currentUser?.id || '10928374'}</p>}

          <div className="institution-badges">
            {isFaculty ? (
              <>
                <span className="badge badge-hacettepe">Computer Engineering</span>
                <span className="badge badge-metu">Professor</span>
                {role === 'coordinator' && <span className="badge badge-itu">Department Head</span>}
              </>
            ) : (
              <span className="badge badge-metu">METU</span>
            )}
          </div>

          {isFaculty ? (
            <div className="profile-meta">
              <div><strong>Email:</strong> {email}</div>
              <div><strong>Office:</strong> {currentUser?.office || 'Room 304'}</div>
              <div><strong>Office Hours:</strong> {currentUser?.officeHours || 'Tue/Thu 14:00 - 16:00'}</div>
              <div><strong>Department:</strong> {department}</div>
            </div>
          ) : (
            <dl className="profile-meta">
              <div>
                <dt>Program</dt>
                <dd>{department}</dd>
              </div>
              <div>
                <dt>Enrollment status</dt>
                <dd>Active</dd>
              </div>
              <div>
                <dt>Semester</dt>
                <dd>Spring 2026</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{email}</dd>
              </div>
            </dl>
          )}
        </div>

        {isFaculty && (
          <a
            href="#"
            className="edit-profile-link"
            onClick={(e) => {
              e.preventDefault();
              setActivePage('ChangePassword');
            }}
          >
            Change Password
          </a>
        )}
      </section>

      {/* --- Role Specific Bottom Section --- */}
      {isFaculty ? (
        <div className="info-section">
          <h3>Academic & Teaching Profile</h3>
          <div className="info-row">
            <span>Title / Academic Rank</span>
            <span>{role === 'coordinator' ? 'Department Head' : 'Full Professor'}</span>
          </div>
          <div className="info-row">
            <span>Primary Department</span>
            <span>Computer Engineering</span>
          </div>
          <div className="info-row">
            <span>Research Interests</span>
            <span>Algorithms, Distributed Systems, Software Engineering</span>
          </div>
          <div className="info-row">
            <span>Assigned Courses (Fall 2026)</span>
            <span>CNGB 111, CNGB 213{role === 'instructor' ? ', MATH 101' : ''}</span>
          </div>
        </div>
      ) : (
        <section className="quick-links">
          <a href="#" className="quick-link" onClick={(e) => { e.preventDefault(); setActivePage('ChangePassword'); }}>
            <h4>Change Password</h4>
          </a>
          <a href="#" className="quick-link" onClick={(e) => { e.preventDefault(); setActivePage('advisor'); }}>
            <h4>Advisor</h4>
          </a>
          <a href="#" className="quick-link" onClick={(e) => { e.preventDefault(); setActivePage('PersonalInfo'); }}>
            <h4>Personal Info</h4>
          </a>
          <a href="#" className="quick-link" onClick={(e) => { e.preventDefault(); setActivePage('AcademicRecord'); }}>
            <h4>Academic Record</h4>
          </a>
          <a href="#" className="quick-link" onClick={(e) => { e.preventDefault(); setActivePage('Calendar'); }}>
            <h4>Calendar</h4>
          </a>
        </section>
      )}
    </main>
  );
}

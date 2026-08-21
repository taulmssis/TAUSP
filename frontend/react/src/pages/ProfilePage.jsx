import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage({ activePage, setActivePage }) {
  const { currentUser: student, loading } = useAuth();

  if (loading) {
    return <div className="loading-container">Loading profile...</div>;
  }

  const fullName = student
    ? `${student.firstName} ${student.lastName}`
    : 'Unknown Student';

  const email = student
    ? (
        student.universityEmail ??
        `${student.firstName}.${student.lastName}@student.tau.edu.az`
      ).toLowerCase()
    : '—';

  return (
    <main className="content profile-content">
      <section className="profile-header">
        <img
          src="/assets/profile.jpeg"
          alt="Profile photo"
          className="profile-photo"
        />

        <div className="profile-identity">
          <h1>{fullName}</h1>

          <div className="institution-badges">
            <span className="badge badge-metu">METU</span>
          </div>

          {student ? (
            <dl className="profile-meta">
              <div>
                <dt>Program</dt>
                <dd>{student.departmentName ?? '—'}</dd>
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
          ) : (
            <p className="error-text">Couldn't load profile details.</p>
          )}
        </div>
      </section>

      <section className="quick-links">
        <a
          href="#"
          className="quick-link"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('ChangePassword');
          }}
        >
          <h4>Change Password</h4>
        </a>

        <a
          href="#"
          className="quick-link"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('advisor');
          }}
        >
          <h4>Advisor</h4>
        </a>

        <a
          href="#"
          className="quick-link"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('PersonalInfo');
          }}
        >
          <h4>Personal Info</h4>
        </a>

        <a
          href="#"
          className="quick-link"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('AcademicRecord');
          }}
        >
          <h4>Academic Record</h4>
        </a>

        <a
          href="#"
          className="quick-link"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('Calendar');
          }}
        >
          <h4>Calendar</h4>
        </a>
      </section>
    </main>
  );
}

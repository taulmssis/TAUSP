import React from 'react';

export default function ProfilePage({ setActivePage }) {
  return (
    <main className="content profile-content">
      <section className="profile-header">
        <img src="/assets/profile.jpeg" alt="Profile photo" className="profile-photo" />

        <div className="profile-identity">
          <h1>Walter White</h1>
          <p className="student-id">Student ID: 2023000000</p>

          <div className="institution-badges">
            <span className="badge badge-metu">METU</span>
          </div>

          <dl className="profile-meta">
            <div><dt>Program</dt><dd>—</dd></div>
            <div><dt>Enrollment status</dt><dd>Active</dd></div>
            <div><dt>Semester</dt><dd>Spring 2026</dd></div>
            <div><dt>Email</dt><dd>name.surname@tau.edu.az</dd></div>
          </dl>
        </div>
      </section>

      <section className="quick-links">
        <button type="button" className="quick-link" onClick={() => setActivePage('change-password')}>
          <h4>Change Password</h4>
        </button>

        <button type="button" className="quick-link" onClick={() => setActivePage('advisor')}>
          <h4>Advisor</h4>
        </button>

        <button type="button" className="quick-link" onClick={() => setActivePage('academic-record')}>
          <h4>Academic Record</h4>
        </button>

        <button type="button" className="quick-link" onClick={() => setActivePage('enrollment')}>
          <h4>Enrollment</h4>
        </button>

        <button type="button" className="quick-link" onClick={() => setActivePage('support')}>
          <h4>Support</h4>
        </button>
      </section>
    </main>
  );
}
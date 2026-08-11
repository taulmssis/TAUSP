import React from 'react';

export default function ProfilePage({ activePage, setActivePage }) {
  return (
    <main className="content profile-content">
      <section className="profile-header">
        <img src="/src/assets/profile-large.jpg" alt="Profile photo" className="profile-photo" />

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
                setActivePage("PersonalInfo");
            }}
        >
            <h4>Personal Info</h4>
        </a>


        <a
            href="#"
            className="quick-link"
            onClick={(e) => {
                e.preventDefault();
                setActivePage("AcademicRecord");
            }}
        >
            <h4>Academic Record</h4>
        </a>

        <a
            href="#"
            className="quick-link"
            onClick={(e) => {
                e.preventDefault();
                setActivePage("Calendar");
            }}
        >
            <h4>Calendar</h4>
        </a>

      </section>
    </main>
  );
}

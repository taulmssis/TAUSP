import React, { useState, useEffect } from 'react';

export default function ProfilePage({ activePage, setActivePage }) {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadStudentProfile() {
      try {
        const token = localStorage.getItem('token');

        if (!token) {
          throw new Error('No authentication token found.');
        }

        const response = await fetch('/api/students/me', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (response.status === 401) {
          throw new Error('You are not authenticated.');
        }

        if (response.status === 403) {
          throw new Error('You are not authorized to access this profile.');
        }

        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`);
        }

        const data = await response.json();

        console.log('Student profile:', data);

        setStudent(data);
      } catch (err) {
        console.error('Failed to load student profile:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadStudentProfile();
  }, []);

  const fullName = student
    ? `${student.firstName} ${student.lastName}`
    : loading
      ? 'Loading...'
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

          {loading && <p>Loading profile...</p>}

          {error && (
            <p className="error-text">
              Couldn't load profile: {error}
            </p>
          )}

          {!loading && !error && student && (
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
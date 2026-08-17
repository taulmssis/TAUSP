import React, { useState, useEffect } from 'react';

export default function ProfilePage({ activePage, setActivePage }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      setError('No token found. Please log in.');
      setLoading(false);
      return;
    }

    fetch('http://localhost:5056/api/students/me', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Error ${res.status}: Failed to fetch profile`);
        }
        return res.json();
      })
      .then((data) => {
        setUser(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Fetch profile error:', err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const getInitials = (firstName, lastName) => {
    const firstInitial = firstName ? firstName.charAt(0) : '';
    const lastInitial = lastName ? lastName.charAt(0) : '';
    return (firstInitial + lastInitial).toUpperCase() || 'U';
  };

  if (loading) {
    return <main className="content profile-content"><p>Loading...</p></main>;
  }

  if (error) {
    return <main className="content profile-content"><p style={{ color: 'red' }}>Error: {error}</p></main>;
  }

  return (
    <main className="content profile-content">
      <section className="profile-header">
        {user?.photoUrl ? (
          <img 
            src={user.photoUrl} 
            alt="Profile photo" 
            className="profile-photo" 
          />
        ) : (
          <div 
            className="profile-photo-initials"
            style={{
              width: '110px',
              height: '110px',
              borderRadius: '50%',
              backgroundColor: '#645067',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.2rem',
              fontWeight: '700',
              letterSpacing: '1px',
              userSelect: 'none',
              flexShrink: 0
            }}
          >
            {getInitials(user?.firstName, user?.lastName)}
          </div>
        )}

        <div className="profile-identity">
          <h1>{user?.firstName} {user?.lastName}</h1>
          <p className="student-id">Student ID: {user?.studentId || user?.id}</p>

          <div className="institution-badges">
            {user?.institution && (
              <span className={`badge badge-${user.institution.toLowerCase()}`}>
                {user.institution.toUpperCase()}
              </span>
            )}
          </div>

          <dl className="profile-meta">
            <div><dt>Program</dt><dd>{user?.program || "—"}</dd></div>
            <div><dt>Enrollment status</dt><dd>{user?.status || "Active"}</dd></div>
            <div><dt>Semester</dt><dd>{user?.semester || "Spring 2026"}</dd></div>
            <div><dt>Email</dt><dd>{user?.email}</dd></div>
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

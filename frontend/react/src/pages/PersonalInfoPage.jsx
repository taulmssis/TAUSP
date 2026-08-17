import React, { useState, useEffect } from "react";

export default function PersonalInfo() {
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

    fetch('/api/students/me', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Error ${res.status}: Failed to fetch personal info`);
        }
        return res.json();
      })
      .then((data) => {
        setUser(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Fetch personal info error:', err);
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
    return <div className="page"><p>Loading...</p></div>;
  }

  if (error) {
    return <div className="page"><p style={{ color: 'red' }}>Error: {error}</p></div>;
  }

  const institutionName = user?.institution || "TAU";

  return (
    <div className="page">
      <h1>Personal Information</h1>

      <div className="profile-card">
        {user?.photoUrl ? (
          <img
            className="profile-photo"
            src={user.photoUrl}
            alt="Profile"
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

        <div className="profile-main">
          <h2>{user?.firstName} {user?.lastName}</h2>

          <p className="student-id">
            Student ID: {user?.studentId || user?.id}
          </p>

          <div className="badges">
            <span className="badge active">
              {user?.status || "Active"}
            </span>

            <span className={`badge ${institutionName.toLowerCase()}`}>
              {institutionName.toUpperCase()}
            </span>

            {user?.department && (
              <span className="badge department">
                {user.department}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="info-section">
        <h2>General Information</h2>

        <div className="info-row">
          <span>Full Name</span>
          <span>{user?.firstName} {user?.lastName}</span>
        </div>

        <div className="info-row">
          <span>Gender</span>
          <span>{user?.gender || "—"}</span>
        </div>

        <div className="info-row">
          <span>Date of Birth</span>
          <span>{user?.dateOfBirth || "—"}</span>
        </div>

        <div className="info-row">
          <span>Nationality</span>
          <span>{user?.nationality || "—"}</span>
        </div>
      </div>

      <div className="info-section">
        <h2>Contact Information</h2>

        <div className="info-row">
          <span>University Email</span>
          <span>{user?.email || "—"}</span>
        </div>

        <div className="info-row">
          <span>Personal Email</span>
          <span>{user?.personalEmail || "—"}</span>
        </div>

        <div className="info-row">
          <span>Phone</span>
          <span>{user?.phone || "—"}</span>
        </div>
      </div>

      <div className="info-section">
        <h2>Address</h2>

        <div className="info-row">
          <span>Country</span>
          <span>{user?.country || "—"}</span>
        </div>

        <div className="info-row">
          <span>City</span>
          <span>{user?.city || "—"}</span>
        </div>

        <div className="info-row">
          <span>Address</span>
          <span>{user?.address || "—"}</span>
        </div>
      </div>
    </div>
  );
}

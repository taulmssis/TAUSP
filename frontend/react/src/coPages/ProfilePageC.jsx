import React from 'react';

export default function ProfilePageC({ setActivePage }) {
  return (
    <div className="content full-width profile-content">
      {/* Faculty Profile Header */}
      <div className="profile-header">
        <img 
          src="/src/assets/head-avatar.png" 
          alt="Instructor Profile" 
          className="profile-photo"
        />
        <div className="profile-identity">
          <h1>Prof. Dr. Saul Goodman</h1>
          <p className="student-id">Faculty ID: 10928374</p>
          
          <div className="institution-badges">
            <span className="badge badge-hacettepe">Computer Engineering</span>
            <span className="badge badge-metu">Instructor</span>
            <span className='badge badge-itu'>Department Head</span>
          </div>

          <div className="profile-meta">
            <div>
              <strong>Email:</strong> sogoodman@tau.edu.az
            </div>
            <div>
              <strong>Office:</strong> Room 304
            </div>
            <div>
              <strong>Office Hours:</strong> Tue/Thu 14:00 - 16:00
            </div>
            <div>
              <strong>Department:</strong> Skibidi Engineering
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
          <span>Department Head</span>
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
          <span>CNGB 111, CNGB 213</span>
        </div>
      </div>
    </div>
  );
}
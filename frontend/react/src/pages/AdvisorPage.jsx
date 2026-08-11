import React from 'react';

export default function AdvisorPage() {
  const advisor = {
    name: 'Dr. Ahmet Coşar',
    title: 'Associate Professor',
    department: 'Computer Engineering',
    email: 'ahmet.cosar@tau.edu.tr',
    phone: '+994 (067) 667-67-67',
    office: 'Floor 3, Room 30x',
    officeHours: [
      { day: 'Monday', time: '01:00 AM - 01:01 AM' },
      { day: 'Wednesday', time: '06:01 PM - 06:01 PM' },
      { day: 'Friday', time: '01:00 PM - 01:01 PM' },
    ],
  };

  return (
    <div className="content">
      <div className="welcome">
        <h1>Academic Advisor</h1>
        <p>Contact details, office location, and weekly office hours.</p>
      </div>

      <div className="info-section">
        <h3 style={{ marginBottom: '16px', color: 'var(--text-main)' }}>Advisor Information</h3>
        <div className="info-row">
          <span>Name:</span>
          <span>{advisor.name}</span>
        </div>
        <div className="info-row">
          <span>Title:</span>
          <span>{advisor.title}</span>
        </div>
        <div className="info-row">
          <span>Department:</span>
          <span>{advisor.department}</span>
        </div>
        <div className="info-row">
          <span>Office Location:</span>
          <span>{advisor.office}</span>
        </div>
      </div>

      <div className="info-section">
        <h3 style={{ marginBottom: '16px', color: 'var(--text-main)' }}>Contact Details</h3>
        <div className="info-row">
          <span>Email:</span>
          <a href={`mailto:${advisor.email}`} style={{ color: 'var(--accent-red)' }}>
            {advisor.email}
          </a>
        </div>
        <div className="info-row">
          <span>Phone:</span>
          <span>{advisor.phone}</span>
        </div>
      </div>

      <div className="info-section">
        <h3 style={{ marginBottom: '16px', color: 'var(--text-main)' }}>Office Hours</h3>
        <table className="enroll-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Day</th>
              <th>Time Slot</th>
            </tr>
          </thead>
          <tbody>
            {advisor.officeHours.map((slot, idx) => (
              <tr key={idx}>
                <td>{slot.day}</td>
                <td>{slot.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

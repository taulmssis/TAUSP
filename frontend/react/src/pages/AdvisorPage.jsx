import React from 'react';

export default function AdvisorPage() {
  // Display-only placeholder for the retired prototype; not a real advisor record.
  const advisor = {
    name: 'Example Advisor',
    title: 'Demonstration only',
    department: 'Example Department',
    email: 'advisor@example.invalid',
    phone: 'Not configured',
    office: 'Not configured',
    officeHours: [
      { day: 'Not configured', time: 'Illustrative schedule only' },
    ],
  };

  return (
    <div className="content">
      <div className="welcome">
        <h1>Academic Advisor</h1>
        <p>Illustrative advisor information for this retired demonstration. It is not a real contact directory.</p>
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
          <span>{advisor.email}</span>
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

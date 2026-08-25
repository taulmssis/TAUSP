import React from 'react';

export default function NotificationsPage() {
  // Sample notification items
  const notifications = [
    {
      id: 1,
      title: 'Assignment Deadline Extended',
      text: 'The deadline for CNGB 111 Homework 2 has been extended to Friday.',
      time: '10 minutes ago',
      unread: true,
    },
    {
      id: 2,
      title: 'Exam Schedule Announced',
      text: 'Midterm exam schedule for Fall 2026 is now available on the portal.',
      time: '2 hours ago',
      unread: false,
    },
  ];

  return (
    <main className="content full-width">
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <h1>Notifications</h1>
        <p>Stay updated with your latest academic announcements and alerts.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {notifications.map((item) => (
          <div
            key={item.id}
            style={{
              padding: '16px',
              borderRadius: '6px',
              border: '1px solid #e0e0e0',
              backgroundColor: item.unread ? '#fdf7fe' : '#ffffff',
              borderLeft: item.unread ? '4px solid #645067' : '1px solid #e0e0e0',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <h3 style={{ fontSize: '1rem', color: '#333', margin: 0 }}>{item.title}</h3>
              <span style={{ fontSize: '0.78rem', color: '#888' }}>{item.time}</span>
            </div>
            <p style={{ fontSize: '0.88rem', color: '#555', margin: 0 }}>{item.text}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
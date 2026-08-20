import React from 'react';

export default function NotificationsPageC() {
  // Sample instructor-specific notifications
  const notifications = [
    {
      id: 1,
      title: 'Assignment Submissions Ready',
      text: '38 students have submitted "CNGB 111 Homework 2". Ready for grading.',
      time: '15 minutes ago',
      //unread: true,
    },
    {
      id: 2,
      title: 'Course Enrollment Update',
      text: '2 new students have enrolled in MATH 101 for the Fall 2026 semester.',
      time: '3 hours ago',
      //unread: true,
    },
    {
      id: 3,
      title: 'Departmental Meeting Reminder',
      text: 'Faculty Board meeting is scheduled for tomorrow at 14:00 in Room 204.',
      time: '1 day ago',
      //unread: false,
    },
  ];

  return (
    <main className="content full-width">
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <h1>Instructor Notifications</h1>
        <p>Track student submissions, course changes, and faculty updates.</p>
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
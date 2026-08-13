import React from 'react';

export default function NotificationsPage() {
  // Sample notification items
  const notifications = [
    {
      id: 1,
      title: 'Assignment Deadline Extended',
      text: 'The deadline for CENG 111 Homework 2 has been extended to Friday.',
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {notifications.map((item) => (
          <div
            key={item.id}
            style={{
              padding: '16px',
              borderRadius: '6px',
              border: '1px solid #e0e0e0',
              backgroundColor: '#ffffff', // Standardized clean white background
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1rem', color: '#333', margin: 0, fontWeight: item.unread ? '600' : '500' }}>
                  {item.title}
                </h3>
                {/* Optional small indicator dot for unread status */}
                {item.unread && (
                  <span 
                    style={{ 
                      width: '8px', 
                      height: '8px', 
                      backgroundColor: '#2563eb', 
                      borderRadius: '50%', 
                      display: 'inline-block' 
                    }} 
                    title="Unread"
                  />
                )}
              </div>
              <span style={{ fontSize: '0.78rem', color: '#888' }}>{item.time}</span>
            </div>
            <p style={{ fontSize: '0.88rem', color: '#555', margin: 0 }}>{item.text}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
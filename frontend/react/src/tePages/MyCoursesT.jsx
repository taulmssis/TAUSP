import React from 'react';

function TeacherCourseCard({ code, name, department, semester, studentsCount, color, setActivePage }) {
  return (
    <div 
      className="course-card" 
      onClick={() => setActivePage && setActivePage('MyCoursesT')}
      style={{ cursor: 'pointer' }}
    >
      <div className={`card-banner banner-${color}`}></div>
      <div className="card-body">
        <span className="course-title" style={{ fontWeight: '700', fontSize: '0.9rem' }}>
          {code}: {name}
        </span>
        <span className="course-dept">{department}</span>
        <div 
          style={{ 
            marginTop: '8px', 
            display: 'flex', 
            justifyContent: 'space-between',
            fontSize: '0.75rem', 
            color: '#666' 
          }}
        >
          <span>{semester}</span>
          <span><strong>{studentsCount}</strong> Students</span>
        </div>
      </div>
    </div>
  );
}

export default function MyCoursesT({ setActivePage }) {
  return (
    <>
      <main className="main-content">
        <div className="greeting">
          <h2>Welcome back, Name!</h2>
        </div>

        <section className="courses-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0 }}>Course Overview</h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Active Semester: Fall 2026
            </span>
          </div>

          <div className="course-grid">
            <TeacherCourseCard 
              code="CNGB 111"
              name="Introduction to Computer Engineering"
              department="Computer Engineering"
              semester="Fall 2026"
              studentsCount={42}
              color="purple"
              setActivePage={setActivePage}
            />
            <TeacherCourseCard 
              code="CNGB 213"
              name="Advanced Computer Networks"
              department="Computer Engineering"
              semester="Fall 2026"
              studentsCount={38}
              color="teal"
              setActivePage={setActivePage}
            />
            <TeacherCourseCard 
              code="ENG 101"
              name="Academic Writing"
              department="YDYO"
              semester="Fall 2026"
              studentsCount={55}
              color="blue"
              setActivePage={setActivePage}
            />
          </div>
        </section>
      </main>

      <aside className="right-sidebar">
        {/* Quick Actions Widget */}
        <div className="widget-box">
          <h4>Quick Actions</h4>
          <div className="widget-content" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
            <button 
              className="btn-primary" 
              style={{ padding: '8px', fontSize: '0.8rem', borderRadius: '4px', cursor: 'pointer', border: 'none' }}
              onClick={() => alert('Grade submission module opening...')}
            >
              + Submit Grades
            </button>
            <button 
              className="btn-secondary" 
              style={{ padding: '8px', fontSize: '0.8rem', borderRadius: '4px', cursor: 'pointer', border: 'none' }}
              onClick={() => alert('Attendance register opening...')}
            >
              Take Attendance
            </button>
          </div>
        </div>

        {/* Announcements Widget */}
        <div className="widget-box">
          <h4>Announcements</h4>
          <div className="widget-content">
            <p><strong>Faculty Notice:</strong></p>
            <p>Midterm grade entry closes on Nov 15th.</p>
            <p style={{ marginTop: '8px' }}>Best regards,<br/>Dean's Office</p>
          </div>
        </div>
      </aside>
    </>
  );
}

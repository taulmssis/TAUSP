import React from 'react';

export default function MyCoursesT({
  setActivePage,
  setSelectedCourse
}) {
  const courses = [
    {
      code: "CNGB 111",
      name: "Introduction to Computer Engineering",
      department: "Computer Engineering",
      semester: "Fall 2026",
      studentsCount: 42,
      color: "purple"
    },
    {
      code: "CNGB 213",
      name: "Advanced Computer Networks",
      department: "Computer Engineering",
      semester: "Fall 2026",
      studentsCount: 38,
      color: "teal"
    },
    {
      code: "ENG 101",
      name: "Academic Writing",
      department: "YDYO",
      semester: "Fall 2026",
      studentsCount: 55,
      color: "blue"
    }
  ];

  return (
    <>
      <main className="main-content">
        <div className="greeting">
          <h2>Welcome back!</h2>
        </div>

        <section className="courses-container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <h3 style={{ margin: 0 }}>Course Overview</h3>

            <span
              style={{
                fontSize: '0.85rem',
                color: 'var(--text-muted)'
              }}
            >
              Active Semester: Fall 2026
            </span>
          </div>

          <div className="course-grid">
            {courses.map((course) => (
              <div
                key={course.code}
                className="course-card"
                onClick={() => {
                  setSelectedCourse(course);
                  setActivePage('CourseDetailsT');
                }}
                style={{
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%'
                }}
              >
                <div
                  className={`card-banner banner-${course.color}`}
                ></div>

                <div className="card-body"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1
                }}
                >
                  <span
                    className="course-title"
                    style={{
                      fontWeight: '700',
                      fontSize: '0.9rem'
                    }}
                  >
                    {course.code}: {course.name}
                  </span>

                  <span className="course-dept">
                    {course.department}
                  </span>

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.75rem',
                      color: '#666'
                    }}
                  >
                    <span>{course.semester}</span>

                    <span>
                      <strong>{course.studentsCount}</strong> Students
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <aside className="right-sidebar">
        <div className="widget-box">
          <h4>Quick Actions</h4>

          <div
            className="widget-content"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              marginTop: '6px'
            }}
          >
            <button
              className="btn-primary"
              style={{
                padding: '8px',
                fontSize: '0.8rem',
                borderRadius: '4px',
                cursor: 'pointer',
                border: 'none'
              }}
              onClick={() => alert('Post Announcement Modal...')}
            >
              + Post Announcement
            </button>
          </div>
        </div>

        <div className="widget-box">
          <h4>Announcements</h4>

          <div className="widget-content">
            <p><strong>Faculty Notice:</strong></p>
            <p>Midterm grade entry closes on Nov 15th.</p>
            <p style={{ marginTop: '8px' }}>
              Best regards,<br />
              Frontend Team
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

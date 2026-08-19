import React, { useEffect, useState } from 'react';

export default function MyCoursesT({
  setActivePage,
  setSelectedCourse
}) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMySections = async () => {
      try {
        const token = localStorage.getItem('token');

        if (!token) {
          setError('You are not logged in.');
          return;
        }

        const response = await fetch('/api/instructors/me/sections', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (response.status === 401) {
          setError('Your session has expired. Please log in again.');
          return;
        }

        if (response.status === 403) {
          setError('You are not authorized to access your sections.');
          return;
        }

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = await response.json();

        setCourses(data);
      } catch (error) {
        console.error('Error loading sections:', error);
        setError('Could not load your courses.');
      } finally {
        setLoading(false);
      }
    };

    fetchMySections();
  }, []);

  const handleCourseClick = (course) => {
    setSelectedCourse(course);
    setActivePage('CourseDetailsT');
  };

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

          {loading && (
            <p>Loading your courses...</p>
          )}

          {!loading && error && (
            <p>{error}</p>
          )}

          {!loading && !error && courses.length === 0 && (
            <p>You are not assigned to any sections.</p>
          )}

          {!loading && !error && courses.length > 0 && (
            <div className="course-grid">
              {courses.map((course, index) => (
                <div
                  key={course.id}
                  className="course-card"
                  onClick={() => handleCourseClick(course)}
                  style={{
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%'
                  }}
                >
                  <div
                    className={`card-banner banner-${
                      ['purple', 'teal', 'blue'][index % 3]
                    }`}
                  />

                  <div className="card-body"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1
                  }}>
                    <span
                      className="course-title"
                      style={{
                        fontWeight: '700',
                        fontSize: '0.9rem'
                      }}
                    >
                      {course.courseCode}: {course.courseName}
                    </span>

                    <span className="course-dept">
                      Section {course.sectionCode}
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
                      <span>{course.semesterName}</span>

                      <span>
                        <strong>{course.enrollmentCount}</strong> Students
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <aside className="right-sidebar">

        <div className="widget-box">
          <h4>Announcements</h4>

          <div className="widget-content">
            <p><strong>Faculty Notice:</strong></p>
            <p>Midterm grade entry closes on Nov 15th.</p>
            <p style={{ marginTop: '8px' }}>
              Best regards,<br />
              Frontend Team
            </p>
            <div>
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
              Post Announcement
            </button>
          </div>
          </div>
        </div>
      </aside>
    </>
  );
}

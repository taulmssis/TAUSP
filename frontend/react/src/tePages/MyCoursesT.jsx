import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

export default function MyCoursesT({
  setActivePage,
  setSelectedCourse,
  isCoordinator = false
}) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mock department courses for coordinator view until backend endpoint is integrated
  const departmentCourses = [
    {
      id: 103,
      courseCode: "CNGB 205",
      courseName: "Data Structures",
      departmentName: "Computer Science",
      semesterName: "Fall 2026",
      instructorName: "Dr. Sarah Johnson",
      sectionCount: 2,
      color: "blue"
    },
    {
      id: 104,
      courseCode: "CNGB 301",
      courseName: "Database Systems",
      departmentName: "Computer Science",
      semesterName: "Fall 2026",
      instructorName: "Dr. Michael Brown",
      sectionCount: 2,
      color: "purple"
    },
    {
      id: 105,
      courseCode: "CNGB 310",
      courseName: "Operating Systems",
      departmentName: "Computer Science",
      semesterName: "Fall 2026",
      instructorName: "Unassigned",
      sectionCount: 3,
      color: "teal"
    }
  ];

  useEffect(() => {
    const fetchMySections = async () => {
      try {
        const response = await apiFetch('/api/instructors/me/sections');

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
      } catch (err) {
        console.error('Error loading sections:', err);
        setError('Could not load your courses.');
      } finally {
        setLoading(false);
      }
    };

    fetchMySections();
  }, []);

  const handleCourseClick = (course) => {
    setSelectedCourse(course);
    setActivePage(isCoordinator ? 'CourseDetailsC' : 'CourseDetailsT');
  };

  const handleDepartmentCourseClick = (course) => {
    setSelectedCourse(course);
    setActivePage('SectionManagementC');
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
              justify: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <h3 style={{ margin: 0 }}>Course Overview</h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Active Semester: Fall 2026
            </span>
          </div>

          {loading && <p>Loading your courses...</p>}
          {!loading && error && <p>{error}</p>}

          {!loading && !error && (
            <>
              {courses.length === 0 ? (
                <p>You are not assigned to any sections.</p>
              ) : (
                <div className={`course-grid ${isCoordinator ? 'coordinator-course-grid' : ''}`}>
                  {courses.map((course, index) => (
                    <div
                      key={course.id || index}
                      className="course-card"
                      onClick={() => handleCourseClick(course)}
                      style={{
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        height: '100%'
                      }}
                    >
                      <div className={`card-banner banner-${['purple', 'teal', 'blue'][index % 3]}`} />

                      <div
                        className="card-body"
                        style={{ display: 'flex', flexDirection: 'column', flex: 1 }}
                      >
                        <span className="course-title" style={{ fontWeight: '700', fontSize: '0.9rem' }}>
                          {course.courseCode || course.code}: {course.courseName || course.name}
                        </span>

                        <span className="course-dept">
                          {course.sectionCode ? `Section ${course.sectionCode}` : (course.departmentName || course.department)}
                        </span>

                        <div
                          style={{
                            marginTop: 'auto',
                            paddingTop: '12px',
                            display: 'flex',
                            justify: 'space-between',
                            fontSize: '0.75rem',
                            color: '#666'
                          }}
                        >
                          <span>{course.semesterName || course.semester || 'Fall 2026'}</span>
                          <span>
                            <strong>{course.enrollmentCount || course.studentsCount || 0}</strong> Students
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Coordinator-Specific Section for Department-wide Courses */}
              {isCoordinator && (
                <>
                  <div className="course-divider" style={{ margin: '24px 0 16px' }}>
                    <span>Department Courses</span>
                  </div>

                  <div className="course-grid coordinator-course-grid">
                    {departmentCourses.map((course) => (
                      <div
                        key={course.id}
                        className="course-card"
                        onClick={() => handleDepartmentCourseClick(course)}
                        style={{
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          height: '100%'
                        }}
                      >
                        <div className={`card-banner banner-${course.color}`} />

                        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                          <span className="course-title" style={{ fontWeight: '700', fontSize: '0.9rem' }}>
                            {course.courseCode}: {course.courseName}
                          </span>

                          <span className="course-dept">{course.departmentName}</span>

                          <div
                            style={{
                              marginTop: 'auto',
                              paddingTop: '12px',
                              display: 'flex',
                              justify: 'space-between',
                              fontSize: '0.75rem',
                              color: '#666'
                            }}
                          >
                            <span>{course.instructorName}</span>
                            <span>
                              <strong>{course.sectionCount}</strong> Sections
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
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

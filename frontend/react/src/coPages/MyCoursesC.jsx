import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncements } from '../utils/useAnnouncements';

const CARD_COLORS = ['purple', 'teal', 'blue', 'cyan'];

export default function MyCoursesC({ setActivePage, setSelectedCourse }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { announcements, loading: announcementsLoading, reload: reloadAnnouncements } = useAnnouncements();

  useEffect(() => {
    async function fetchCoordinatorCourses() {
      setLoading(true);
      setError(null);

      try {
        const res = await apiFetch('/api/instructors/me/my-courses');
        if (!res.ok) {
          throw new Error(`Failed to fetch courses (${res.status})`);
        }
        const data = await res.json();
        setCourses(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error fetching coordinator courses:', err);
        setError(err.message || 'Error loading courses.');
      } finally {
        setLoading(false);
      }
    }

    fetchCoordinatorCourses();
  }, []);

  const latestAnnouncement = announcements?.[0];

  return (
    <>
      <main className="main-content">
        <div className="greeting">
          <h2>Welcome back!</h2>
        </div>

        <section className="courses-container">
          <div className="course-overview-header">
            <h3>Course Overview</h3>
          </div>

          {loading && <p>Loading courses...</p>}
          {error && <p style={{ color: 'red' }}>Error loading data: {error}</p>}

          {!loading && !error && (
            <div className="course-grid coordinator-course-grid">
              {courses.length === 0 ? (
                <p style={{ color: '#666' }}>No courses assigned.</p>
              ) : (
                courses.map((course, idx) => {
                  const cardColor = CARD_COLORS[idx % CARD_COLORS.length];
                  const courseId = course.id || course.ID || course.sectionId || course.courseId;

                  return (
                    <div
                      key={courseId || idx}
                      className="course-card"
                      onClick={() => {
                        setSelectedCourse(course);
                        setActivePage('CourseDetailsC');
                      }}
                      style={{
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        height: '100%',
                      }}
                    >
                      <div className={`card-banner banner-${cardColor}`}></div>
                      <div
                        className="card-body"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          flex: 1,
                        }}
                      >
                        <span
                          className="course-title"
                          style={{
                            fontWeight: '700',
                            fontSize: '0.9rem',
                          }}
                        >
                          {course.courseCode || course.CourseCode}: {course.courseName || course.CourseName} 
                          {course.sectionCode || course.SectionCode ? ` (${course.sectionCode || course.SectionCode})` : ''}
                        </span>

                        <span className="course-dept">
                          {course.departmentName || course.DepartmentName || `Capacity: ${course.capacity || course.Capacity || 'N/A'}`}
                        </span>

                        <div
                          style={{
                            marginTop: 'auto',
                            paddingTop: '12px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '0.75rem',
                            color: '#666',
                          }}
                        >
                          <span>{course.semesterName || course.SemesterName || 'Current Semester'}</span>
                          <span>
                            <strong>{course.enrolledStudentCount ?? course.EnrolledStudentCount ?? 0}</strong> Students
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>
      </main>

      {/* RIGHT SIDEBAR - ANNOUNCEMENTS */}
      <aside className="right-sidebar">
        <div className="widget-box">
          <h4>Announcements</h4>
          <div className="widget-content">
            {announcementsLoading ? (
              <p>Loading announcement...</p>
            ) : latestAnnouncement ? (
              <>
                <p><strong>{latestAnnouncement.title || latestAnnouncement.Title}:</strong></p>
                <p>{latestAnnouncement.content || latestAnnouncement.Content}</p>
              </>
            ) : (
              <p>No recent announcements.</p>
            )}

            <div style={{ marginTop: '12px' }}>
              <button
                className="btn-primary"
                style={{
                  padding: '8px',
                  fontSize: '0.8rem',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  border: 'none',
                }}
                onClick={() => {
                  reloadAnnouncements();
                  alert('Refreshed announcements list!');
                }}
              >
                Refresh Announcements
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

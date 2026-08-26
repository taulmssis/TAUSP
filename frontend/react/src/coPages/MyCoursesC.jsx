import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncements } from '../utils/useAnnouncements';

const CARD_COLORS = ['purple', 'teal', 'blue', 'cyan'];

export default function MyCoursesC({ setActivePage, setSelectedCourse }) {
  const [mySections, setMySections] = useState([]);
  const [deptCourses, setDeptCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { announcements, loading: announcementsLoading, reload: reloadAnnouncements } = useAnnouncements();

  useEffect(() => {
    async function fetchCoordinatorData() {
      setLoading(true);
      setError(null);

      try {
        const [sectionsRes, coursesRes] = await Promise.all([
          apiFetch('/api/instructors/me/department/sections', { method: 'GET' }),
          apiFetch('/api/instructors/me/department/courses', { method: 'GET' }),
        ]);

        if (!sectionsRes.ok) throw new Error(`Failed sections fetch: ${sectionsRes.status}`);
        if (!coursesRes.ok) throw new Error(`Failed courses fetch: ${coursesRes.status}`);

        const sectionsData = await sectionsRes.json();
        const coursesData = await coursesRes.json();

        setMySections(sectionsData);
        setDeptCourses(coursesData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchCoordinatorData();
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
            <>
              {/* MY COURSES / SECTIONS */}
              <div className="course-grid coordinator-course-grid">
                {mySections.map((section, idx) => {
                  const cardColor = CARD_COLORS[idx % CARD_COLORS.length];
                  return (
                    <div
                      key={section.id || section.ID}
                      className="course-card"
                      onClick={() => {
                        setSelectedCourse(section);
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
                          {section.courseCode || section.CourseCode}: {section.courseName || section.CourseName} ({section.sectionCode || section.SectionCode})
                        </span>

                        <span className="course-dept">
                          Section Capacity: {section.capacity || section.Capacity}
                        </span>

                        <div
                          style={{
                            marginTop: 'auto',
                            paddingTop: '12px',
                            display: 'flex',
                            justify: 'space-between',
                            fontSize: '0.75rem',
                            color: '#666',
                          }}
                        >
                          <span>{section.semesterName || section.SemesterName}</span>
                          <span>
                            <strong>{section.enrolledStudentCount ?? section.EnrolledStudentCount ?? 0}</strong> Students
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* SECTION DIVIDER */}
              <div className="course-divider">
                <span>Department Courses</span>
              </div>

              {/* DEPARTMENT COURSES */}
              <div className="course-grid coordinator-course-grid">
                {deptCourses.map((course, idx) => {
                  const cardColor = CARD_COLORS[idx % CARD_COLORS.length];
                  return (
                    <div
                      key={course.id || course.ID}
                      className="course-card"
                      onClick={() => {
                        setSelectedCourse(course);
                        setActivePage('SectionManagementC');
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
                        </span>

                        <span className="course-dept">
                          {course.departmentName || course.DepartmentName}
                        </span>

                        <div
                          style={{
                            marginTop: 'auto',
                            paddingTop: '12px',
                            display: 'flex',
                            justify: 'space-between',
                            fontSize: '0.75rem',
                            color: '#666',
                          }}
                        >
                          <span>TAU: {course.tauCredits || course.TAUCredits} | ECTS: {course.ectsCredits || course.ECTSCredits}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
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

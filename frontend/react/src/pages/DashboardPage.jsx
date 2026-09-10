import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncements } from '../utils/useAnnouncements';
import { useUpcomingEvents } from '../utils/useUpcomingEvents';
import { formatEventWhen, formatRelativeTime } from '../utils/time';

function CourseCard({ title, code, dept, color, onClick }) {
  return (
    <div className="course-card" onClick={onClick} style={{ cursor: 'pointer' }}>
      <div className={`card-banner banner-${color}`} />
      <div className="card-body">
        <h4 className="course-title">{title}</h4>
        <p className="course-code" style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{code}</p>
        {dept && <span className="course-dept">{dept}</span>}
      </div>
    </div>
  );
}

export default function DashboardPage({ setActivePage }) {
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const { announcements, error: announcementsError } = useAnnouncements();
  const { events: upcomingEvents, error: eventsError } = useUpcomingEvents(3);

  useEffect(() => {
    let cancelled = false;

    const fetchCourses = async () => {
      try {
        const res = await apiFetch('/api/students/me/dashboard/courses', { method: 'GET' });
        if (!res.ok) throw new Error(`Status: ${res.status}`);
        const data = await res.json();
        
        if (!cancelled) {
          const courseList = Array.isArray(data) ? data : data.courses || [];
          setCourses(courseList);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchCourses();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="dashboard-layout">
      {/* Main Left Content Area */}
      <main className="main-content">
        <h2>Dashboard</h2>

        <div className="courses-container">
          <h3>My Courses</h3>
          {isLoading && <p style={{ marginTop: '12px' }}>Loading courses...</p>}
          {error && <p style={{ color: 'red', marginTop: '12px' }}>Error loading courses: {error}</p>}
          
          {!isLoading && !error && (
            <div className="course-grid" style={{ marginTop: '16px' }}>
              {courses.length === 0 ? (
                <p className="muted-text">No courses found.</p>
              ) : (
                courses.map((course, index) => {
                  const courseNameVal = course.courseName || course.title;
                  const sectionCodeVal = course.sectionCode || course.code;

                  return (
                    <CourseCard
                      key={course.enrollmentId || index}
                      title={courseNameVal}
                      code={sectionCodeVal}
                      color={index % 2 === 0 ? 'gray' : 'purple'}
                      onClick={() => {
                        if (setActivePage) {
                          setActivePage('course-detail', { enrollmentId: course.enrollmentId });
                        }
                      }}
                    />
                  );
                })
              )}
            </div>
          )}
        </div>
      </main>

      {/* Right Sidebar Widgets */}
      <aside className="right-sidebar">
        {/* Announcements Widget */}
        <div className="widget-box">
          <h4>Announcements</h4>
          <div className="widget-content" style={{ marginTop: '8px' }}>
            {announcementsError && <p style={{ color: 'red' }}>Couldn't load announcements.</p>}
            {!announcementsError && announcements?.length === 0 && (
              <p className="muted-text">No announcements.</p>
            )}
            {!announcementsError &&
              announcements?.map((item, i) => (
                <p key={item.id || i} style={{ marginBottom: '10px' }}>
                  <strong>{item.title}</strong>
                  <br />
                  <span className="muted-text">
                    {formatRelativeTime(item.createdAt || item.date)}
                  </span>
                </p>
              ))}
          </div>
        </div>

        {/* Upcoming Events Widget */}
        <div className="widget-box">
          <h4>Upcoming events</h4>
          <div className="widget-content" style={{ marginTop: '8px' }}>
            {eventsError && <p style={{ color: 'red' }}>Couldn't load events.</p>}
            {!eventsError && upcomingEvents?.length === 0 && (
              <p className="muted-text">Nothing coming up.</p>
            )}
            {!eventsError &&
              upcomingEvents?.map((evt, i) => (
                <p key={evt.id || i} style={{ marginBottom: '10px' }}>
                  <strong>{evt.title}</strong>
                  <br />
                  <span className="muted-text">
                    {evt.courseCode} · {formatEventWhen(evt.start)}
                  </span>
                </p>
              ))}
            <a
              href="#"
              className="link-red"
              onClick={(e) => {
                e.preventDefault();
                if (setActivePage) {
                  setActivePage('calendar');
                }
              }}
              style={{ color: 'var(--accent-red)', textDecoration: 'none', fontWeight: '500' }}
            >
              Go to calendar...
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}

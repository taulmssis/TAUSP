import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncements } from '../utils/useAnnouncements';
import { useUpcomingEvents } from '../utils/useUpcomingEvents';
import { formatEventWhen } from '../utils/time';

function CourseCard({ title, code, dept, color, onClick }) {
  return (
    <div
      className="course-card"
      onClick={onClick}
      style={{ cursor: 'pointer', userSelect: 'none' }}
    >
      <div className={`card-banner banner-${color}`}></div>
      <div className="card-body">
        <span className="course-title">{code ? `${code}: ${title}` : title}</span>
        {dept && <span className="course-dept">{dept}</span>}
      </div>
    </div>
  );
}

export default function DashboardPage({ setActivePage, setSelectedCourse }) {
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const { announcements, error: announcementsError } = useAnnouncements();
  const { events: upcomingEvents, error: eventsError } = useUpcomingEvents(3);

  useEffect(() => {
    let cancelled = false;

    const fetchCourses = async () => {
      try {
        // "my courses" = own enrollments, not the admin-facing /api/courses catalog
        const meResponse = await apiFetch('/api/students/me', { method: 'GET' });
        if (!meResponse.ok) throw new Error(`Status: ${meResponse.status}`);
        const me = await meResponse.json();

        const enrollmentsResponse = await apiFetch(
          `/api/enrollments/by-student/${me.studentId}`,
          { method: 'GET' }
        );
        if (!enrollmentsResponse.ok) throw new Error(`Status: ${enrollmentsResponse.status}`);
        const enrollments = await enrollmentsResponse.json();

        if (cancelled) return;
        setCourses(enrollments.filter((e) => e.status === 'Enrolled'));
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchCourses();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <main className="main-content">
        <div className="greeting">
          <h2>Hi, NAME!</h2>
        </div>

        <section className="courses-container">
          <h3>Course overview</h3>

          {isLoading && <p>Loading courses...</p>}
          {error && <p style={{ color: 'red' }}>Error loading courses: {error}</p>}

          {!isLoading && !error && (
            <div className="course-grid">
              {courses.length === 0 ? (
                <p>No courses found.</p>
              ) : (
                courses.map((course, index) => (
                  <CourseCard
                    key={course.enrollmentId}
                    title={course.courseName}
                    code={course.sectionCode}
                    color={index % 2 === 0 ? 'gray' : 'purple'}
                    onClick={() => {
                      if (setSelectedCourse) {
                        setSelectedCourse({
                          enrollmentId: course.enrollmentId,
                          sectionId: course.sectionID,
                          courseName: course.courseName,
                          sectionCode: course.sectionCode,
                        });
                      }
                      setActivePage && setActivePage('example1');
                    }}
                  />
                ))
              )}
            </div>
          )}
        </section>
      </main>

      <aside className="right-sidebar">
        <div className="widget-box">
          <h4>Announcements</h4>
          <div className="widget-content">
            {announcementsError && <p style={{ color: 'red' }}>Couldn't load announcements.</p>}
            {!announcementsError && announcements.length === 0 && (
              <p className="muted-text">No announcements yet.</p>
            )}
            {!announcementsError &&
              announcements.slice(0, 2).map((a) => (
                <p key={a.id}>
                  <strong>{a.title}</strong>
                  <br />
                  {a.content}
                </p>
              ))}
          </div>
        </div>

        <div className="widget-box">
          <h4>Upcoming events</h4>
          <div className="widget-content">
            {eventsError && <p style={{ color: 'red' }}>Couldn't load events.</p>}
            {!eventsError && upcomingEvents.length === 0 && (
              <p className="muted-text">Nothing coming up.</p>
            )}
            {!eventsError &&
              upcomingEvents.map((evt, i) => (
                <p key={i} style={{ marginBottom: '6px' }}>
                  <strong>{evt.title}</strong>
                  <br />
                  <span className="muted-text">{evt.courseCode} · {formatEventWhen(evt.start)}</span>
                </p>
              ))}
            <a
              href="#"
              className="link-red"
              onClick={(e) => {
                e.preventDefault();
                if (setActivePage) setActivePage('Calendar');
              }}
            >
              Go to calendar...
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}

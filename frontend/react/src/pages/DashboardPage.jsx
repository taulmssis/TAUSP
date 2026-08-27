import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncements } from '../utils/useAnnouncements';
import { useUpcomingEvents } from '../utils/useUpcomingEvents';
import { formatEventWhen, formatRelativeTime } from '../utils/time';

function CourseCard({ title, code, dept, color, onClick }) {
  return (
    <div className={`course-card ${color}`} onClick={onClick}>
      <div className="course-card-header">
        <h3>{title}</h3>
        <p>{code}</p>
      </div>
      {dept && <span className="course-dept">{dept}</span>}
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
        // Updated to student-specific enrollment endpoint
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
    <main className="main-content">
      <h2>Dashboard</h2>

      {/* Courses Grid */}
      <div className="courses-section">
        <h3>My Courses</h3>
        {isLoading && <p>Loading courses...</p>}
        {error && <p style={{ color: 'red' }}>Error loading courses: {error}</p>}
        {!isLoading && !error && (
          <div className="courses-grid">
            {courses.length === 0 ? (
              <p className="muted-text">No courses found.</p>
            ) : (
              courses.map((course, index) => {
                const sectionIdVal = course.sectionId || course.sectionID;
                const courseNameVal = course.courseName || course.title;
                const sectionCodeVal = course.sectionCode || course.code;

                return (
                  <CourseCard
                    key={course.enrollmentId || index}
                    title={courseNameVal}
                    code={sectionCodeVal}
                    color={index % 2 === 0 ? 'gray' : 'purple'}
                    onClick={() => {
                      if (setSelectedCourse) {
                        setSelectedCourse({
                          enrollmentId: course.enrollmentId,
                          sectionId: sectionIdVal,
                          courseName: courseNameVal,
                          sectionCode: sectionCodeVal,
                        });
                      }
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

      {/* Announcements and Upcoming Events Widgets */}
      <div className="dashboard-widgets">
        {/* Announcements Widget */}
        <div className="widget-box">
          <h4>Announcements</h4>
          <div className="widget-content">
            {announcementsError && <p style={{ color: 'red' }}>Couldn't load announcements.</p>}
            {!announcementsError && announcements?.length === 0 && (
              <p className="muted-text">No announcements.</p>
            )}
            {!announcementsError &&
              announcements?.map((item, i) => (
                <p key={i} style={{ marginBottom: '6px' }}>
                  <strong>{item.title}</strong>
                  <br />
                  <span className="muted-text">{formatRelativeTime(item.createdAt)}</span>
                </p>
              ))}
          </div>
        </div>

        {/* Upcoming Events Widget */}
        <div className="widget-box">
          <h4>Upcoming events</h4>
          <div className="widget-content">
            {eventsError && <p style={{ color: 'red' }}>Couldn't load events.</p>}
            {!eventsError && upcomingEvents?.length === 0 && (
              <p className="muted-text">Nothing coming up.</p>
            )}
            {!eventsError &&
              upcomingEvents?.map((evt, i) => (
                <p key={i} style={{ marginBottom: '6px' }}>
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
                if (setActivePage) setActivePage('Calendar');
              }}
            >
              Go to calendar...
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}

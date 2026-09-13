import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';
import { getUserIdFromToken } from '../utils/jwt';
import { useAnnouncements } from '../utils/useAnnouncements';
import AnnouncementComposer from '../components/AnnouncementComposer';
import '../pages/DashboardPage.css';


const Icon = {
  Cap: (p) => (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
      <path d="M12 3 2 8l10 5 10-5-10-5Z" strokeLinejoin="round" />
      <path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5" strokeLinejoin="round" />
      <path d="M22 8v6" strokeLinecap="round" />
    </svg>
  ),
  Building: (p) => (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M9 21v-4h6v4M9 7h1M9 11h1M14 7h1M14 11h1" strokeLinecap="round" />
    </svg>
  ),
  Calendar: (p) => (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
    </svg>
  ),
  Users: (p) => (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
      <circle cx="9" cy="8" r="3" />
      <path d="M2.5 19c1-3.2 3.4-4.8 6.5-4.8s5.5 1.6 6.5 4.8" strokeLinecap="round" />
      <path d="M16 8.2a3 3 0 1 1 0 5.9M19 19c-.5-2-1.6-3.4-3-4.2" strokeLinecap="round" />
    </svg>
  ),
  CalendarOff: (p) => (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
      <path d="m9 14 6 6m0-6-6 6" strokeLinecap="round" />
    </svg>
  ),
  Bell: (p) => (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
      <path d="M6 10a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z" strokeLinejoin="round" />
      <path d="M10 18.5a2 2 0 0 0 4 0" strokeLinecap="round" />
    </svg>
  ),
  BellOff: (p) => (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}>
      <path d="M6 10a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z" strokeLinejoin="round" />
      <path d="M10 18.5a2 2 0 0 0 4 0M3 3l18 18" strokeLinecap="round" />
    </svg>
  ),
};

const ACCENTS = ['purple', 'teal', 'blue', 'yellow', 'cyan', 'rose', 'indigo'];

function EmptyState({ icon, title, hint }) {
  return (
    <div className="dash-empty-state">
      <div className="dash-empty-icon">{icon}</div>
      <p className="dash-empty-title">{title}</p>
      {hint && <p className="dash-empty-hint">{hint}</p>}
    </div>
  );
}

function CourseCard({ course, index, onClick }) {
  const courseCode = course.courseCode || course.CourseCode;
  const courseName = course.courseName || course.CourseName;
  const sectionCode = course.sectionCode || course.SectionCode;
  const department = course.departmentName || course.DepartmentName;
  const semester = course.semesterName || course.SemesterName || 'Current Semester';
  const studentCount = course.enrolledStudentCount ?? course.EnrolledStudentCount ?? 0;

  return (
    <button
      type="button"
      className={`dash-card dash-accent-${ACCENTS[index % ACCENTS.length]}`}
      onClick={onClick}
    >
      <div className="dash-card-banner">
        <span className="dash-card-code">{courseCode}</span>
        {sectionCode && <span className="dash-card-section">Sec {sectionCode}</span>}
      </div>
      <div className="dash-card-body">
        <h5 className="dash-card-name">{courseName}</h5>
        <div className="dash-card-meta">
          {department && (
            <span><Icon.Building /> {department}</span>
          )}
          <span><Icon.Calendar /> {semester}</span>
        </div>
        <div className="dash-card-schedule">
          <Icon.Users /> {studentCount} Students
        </div>
      </div>
    </button>
  );
}

export default function MyCoursesC({ setActivePage }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { announcements, error: announcementsError, reload: reloadAnnouncements } = useAnnouncements();
  const [isPosting, setIsPosting] = useState(false);
  const currentUserId = getUserIdFromToken();

  const handleDeleteAnnouncement = async (id) => {
    if (!window.confirm('Delete this announcement for everyone?')) return;

    try {
      const response = await apiFetch(`/api/announcements/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message || 'Could not delete announcement.');
      }

      reloadAnnouncements();
    } catch (err) {
      alert(err.message || 'Could not delete announcement.');
    }
  };  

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
    <main className="main-content dash-page">
      <header className="dash-header">
        <h2 className="dash-title"><Icon.Cap className="dash-title-icon" /> My Courses</h2>
        <p className="dash-subtitle">The sections you teach this semester.</p>
      </header>

      <section className="dash-widget-box dash-section">
        <div className="dash-section-head">
          <h3 className="dash-section-title">
            <Icon.Cap className="dash-section-icon" /> Course Overview
            <span className="dash-count-pill">{courses.length}</span>
          </h3>
        </div>

        {loading && <p className="dash-muted-text">Loading courses...</p>}
        {error && <p className="dash-error-text">Error loading data: {error}</p>}

        {!loading && !error && (
          courses.length === 0 ? (
            <EmptyState
              icon={<Icon.CalendarOff />}
              title="No courses assigned."
              hint="Sections assigned to you this semester will show up here."
            />
          ) : (
            <div className="dash-card-grid">
              {courses.map((course, index) => {
                const courseId = course.id || course.ID || course.sectionId || course.courseId;
                return (
                  <CourseCard
                    key={courseId || index}
                    course={course}
                    index={index}
                    onClick={() => setActivePage('CourseDetailsC', { sectionId: courseId })}
                  />
                );
              })}
            </div>
          )
        )}
      </section>

      <div className="dash-widgets-row">
        <section className="dash-widget-box dash-side-widget">
          <h4 className="dash-widget-title"><Icon.Bell /> Announcements</h4>
          <div className="dash-widget-content">
            {announcementsError && <p className="dash-error-text">Couldn't load announcements.</p>}

            {!announcementsError && announcements.length === 0 && (
              <EmptyState icon={<Icon.BellOff />} title="No announcements yet." />
            )}

            {!announcementsError &&
              announcements.slice(0, 3).map((a) => {
                const announcementId = a.id ?? a.ID;
                const authorUserId = a.userID ?? a.UserID;
                const isMine = Number(authorUserId) === Number(currentUserId);

                return (
                  <div key={announcementId} className="dash-list-item">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '12px',
                        alignItems: 'flex-start',
                      }}
                    >
                      <strong>{a.title || a.Title}</strong>

                      {isMine && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(announcementId)}
                          title="Delete announcement"
                          style={{
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            color: '#b42318',
                            padding: '2px 4px',
                          }}
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      )}
                    </div>

                    <span className="dash-muted-text">
                      {a.content || a.Content}
                    </span>
                  </div>
                );
              })}

            {isPosting ? (
              <div style={{ marginTop: '10px' }}>
                <AnnouncementComposer
                  onPosted={() => {
                    setIsPosting(false);
                    reloadAnnouncements();
                  }}
                  onCancel={() => setIsPosting(false)}
                />
              </div>
            ) : (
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
                  onClick={() => setIsPosting(true)}
                >
                  Post Announcement
                </button>
              </div>
            )}            
          </div>
        </section>
      </div>
    </main>
  );
}

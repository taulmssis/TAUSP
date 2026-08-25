import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncements } from '../utils/useAnnouncements';
import { useUpcomingEvents } from '../utils/useUpcomingEvents';
import { formatEventWhen } from '../utils/time';

const TYPE_LABEL = { Assignment: 'Assignment', Quiz: 'Quiz', Midterm: 'Midterm', Final: 'Final exam' };

// 14-week template (Fall semester, Oct 6 - Jan 11). No backend concept of "weeks" yet,
// so these ranges are still just a placeholder structure — real assessments below get
// bucketed into whichever week their date falls in; weeks with nothing stay empty.
const weeks = [
  { id: 1, dateRange: '6 October - 12 October', start: [10, 6], end: [10, 12] },
  { id: 2, dateRange: '13 October - 19 October', start: [10, 13], end: [10, 19] },
  { id: 3, dateRange: '20 October - 26 October', start: [10, 20], end: [10, 26] },
  { id: 4, dateRange: '27 October - 2 November', start: [10, 27], end: [11, 2] },
  { id: 5, dateRange: '3 November - 9 November', start: [11, 3], end: [11, 9] },
  { id: 6, dateRange: '10 November - 16 November', start: [11, 10], end: [11, 16] },
  { id: 7, dateRange: '17 November - 23 November', start: [11, 17], end: [11, 23] },
  { id: 8, dateRange: '24 November - 30 November', start: [11, 24], end: [11, 30] },
  { id: 9, dateRange: '1 December - 7 December', start: [12, 1], end: [12, 7] },
  { id: 10, dateRange: '8 December - 14 December', start: [12, 8], end: [12, 14] },
  { id: 11, dateRange: '15 December - 21 December', start: [12, 15], end: [12, 21] },
  { id: 12, dateRange: '22 December - 28 December', start: [12, 22], end: [12, 28] },
  { id: 13, dateRange: '29 December - 4 January', start: [12, 29], end: [1, 4] },
  { id: 14, dateRange: '5 January - 11 January', start: [1, 5], end: [1, 11] },
];

// Matches by month/day only (ignores year) so the template works for any semester year.
// Handles the Dec->Jan wraparound for weeks 13/14.
function inWeekRange(dateStr, start, end) {
  const d = new Date(dateStr);
  const val = (d.getMonth() + 1) * 100 + d.getDate();
  const s = start[0] * 100 + start[1];
  const e = end[0] * 100 + end[1];
  return s <= e ? (val >= s && val <= e) : (val >= s || val <= e);
}

function AssessmentItem({ a, onClick }) {
  const isAssignment = a.type === 'Assignment';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
      <i
        className={`fa-solid ${isAssignment ? 'fa-file-pen' : 'fa-graduation-cap'}`}
        style={{ color: isAssignment ? '#2563eb' : '#888', fontSize: '1.2rem' }}
      ></i>
      {isAssignment ? (
        <a
          href="#"
          onClick={(e) => { e.preventDefault(); onClick(a); }}
          style={{ color: '#a01220', textDecoration: 'none', fontWeight: '600' }}
        >
          {a.title}
        </a>
      ) : (
        <span style={{ fontWeight: '500', color: '#333' }}>{a.title}</span>
      )}
      <span style={{ fontSize: '0.78rem', background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: '4px' }}>
        {TYPE_LABEL[a.type] || a.type} · {formatEventWhen(a.scheduledStart)}
      </span>
    </div>
  );
}

// Course content view for a single enrollment. Needs `selectedCourse` (set by the
// course card click on Dashboard/MyCourses) to know which section to load.
export default function Example1({ setActivePage, setSelectedAssignment, selectedCourse }) {
  const [assessments, setAssessments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [collapsedWeeks, setCollapsedWeeks] = useState({});
  const [isGeneralCollapsed, setIsGeneralCollapsed] = useState(false);

  const { announcements, error: announcementsError } = useAnnouncements();
  const { events: upcomingEvents, error: eventsError } = useUpcomingEvents(3);

  useEffect(() => {
    if (!selectedCourse) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;

    const load = async () => {
      try {
        const res = await apiFetch(`/api/assessments/section/${selectedCourse.sectionId}`, { method: 'GET' });
        if (!res.ok) throw new Error(`Status: ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setAssessments(data.slice().sort((a, b) => new Date(a.scheduledStart) - new Date(b.scheduledStart)));
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [selectedCourse]);

  const toggleWeek = (id) => {
    setCollapsedWeeks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAssignmentClick = (assessment) => {
    if (setSelectedAssignment) {
      setSelectedAssignment({
        assignmentId: assessment.assessmentId, // Assignment shares its PK with the parent Assessment
        enrollmentId: selectedCourse.enrollmentId,
        title: assessment.title,
      });
    }
    if (setActivePage) setActivePage('assignment-details');
  };

  if (!selectedCourse) {
    return (
      <main className="main-content">
        <p>No course selected.</p>
        <button className="btn-moodle-sec" onClick={() => setActivePage && setActivePage('my-courses')}>
          ← Back to My Courses
        </button>
      </main>
    );
  }

  return (
    <div style={{ padding: '20px 0', width: '100%' }}>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '700', color: '#111', margin: '0 0 6px 0' }}>
          {selectedCourse.sectionCode ? `${selectedCourse.sectionCode}: ${selectedCourse.courseName}` : selectedCourse.courseName}
        </h1>
        <nav style={{ fontSize: '0.85rem', color: '#a01220' }}>
          <span style={{ cursor: 'pointer' }} onClick={() => setActivePage && setActivePage('dashboard')}>Dashboard</span> / {' '}
          <span style={{ cursor: 'pointer' }} onClick={() => setActivePage && setActivePage('my-courses')}>My courses</span> / {' '}
          <span style={{ color: '#555' }}>{selectedCourse.courseName}</span>
        </nav>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '20px', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

          {isLoading && <p>Loading course content...</p>}
          {error && <p style={{ color: 'red' }}>Couldn't load assignments/exams: {error}</p>}

          {/* GENERAL SECTION */}
          <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
            <div
              onClick={() => setIsGeneralCollapsed(!isGeneralCollapsed)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
            >
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#ba122b', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className={`fa-solid ${isGeneralCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '0.85rem' }}></i>
                General
              </h3>
              <span style={{ fontSize: '0.8rem', color: '#ba122b' }}>
                {isGeneralCollapsed ? 'Expand' : 'Collapse all'}
              </span>
            </div>

            {!isGeneralCollapsed && (
              <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', color: '#a01220' }}>
                  <i className="fa-solid fa-bullhorn" style={{ color: '#ba122b' }}></i>
                  <span>Announcements</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', color: '#a01220' }}>
                  <i className="fa-solid fa-comments" style={{ color: '#ba122b' }}></i>
                  <span>Course Discussion Forum</span>
                </div>
              </div>
            )}
          </div>

          {/* DYNAMIC WEEKS */}
          {weeks.map((week) => {
            const isCollapsed = collapsedWeeks[week.id];
            const weekAssessments = assessments.filter((a) => inWeekRange(a.scheduledStart, week.start, week.end));

            return (
              <div
                key={week.id}
                style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}
              >
                <div
                  onClick={() => toggleWeek(week.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
                >
                  <i className={`fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '0.85rem', color: '#ba122b' }}></i>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', color: '#333', fontWeight: '500' }}>
                    {week.dateRange}
                  </h4>
                </div>

                {!isCollapsed && (
                  <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #f0f0f0', paddingLeft: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

                    {/* Week 1: syllabus placeholder — no course-materials endpoint yet, kept as template */}
                    {week.id === 1 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                        <i className="fa-solid fa-file-pdf" style={{ color: '#dc2626', fontSize: '1.2rem' }}></i>
                        <a
                          href="/assets/syllabus.pdf"
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#a01220', textDecoration: 'none', fontWeight: '500' }}
                        >
                          Syllabus & Lecture 1: Introduction to Course.pdf
                        </a>
                      </div>
                    )}

                    {weekAssessments.map((a) => (
                      <AssessmentItem key={a.assessmentId} a={a} onClick={handleAssignmentClick} />
                    ))}

                    {week.id !== 1 && weekAssessments.length === 0 && (
                      <p style={{ margin: 0, fontSize: '0.85rem', color: '#888' }}>
                        No materials posted for this week yet.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

        </div>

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
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncementsContext } from '../context/AnnouncementsContext';
import { useUpcomingEvents } from '../utils/useUpcomingEvents';
import { formatEventWhen, formatRelativeTime } from '../utils/time';
import AcademicWarningBanner from '../components/AcademicWarningBanner';
import './DashboardPage.css';

const Icon = {
    Layers: (p) => (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M12 3 3 8l9 5 9-5-9-5Z" strokeLinejoin="round" />
            <path d="M3 12l9 5 9-5M3 16l9 5 9-5" strokeLinejoin="round" />
        </svg>
    ),
    Cap: (p) => (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M12 3 2 8l10 5 10-5-10-5Z" strokeLinejoin="round" />
            <path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5" strokeLinejoin="round" />
            <path d="M22 8v6" strokeLinecap="round" />
        </svg>
    ),
    ChalkboardUser: (p) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="8" r="3.2" />
            <path d="M5.5 20c1.2-3.5 3.7-5.3 6.5-5.3s5.3 1.8 6.5 5.3" strokeLinecap="round" />
        </svg>
    ),
    Hash: (p) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M9 3.5 7 20.5M17 3.5l-2 17M4 8.5h16M3.3 15.5h16" strokeLinecap="round" />
        </svg>
    ),
    Clock: (p) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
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
    CalendarClock: (p) => (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
            <circle cx="15.5" cy="15.5" r="4" />
            <path d="M15.5 13.5V15.5l1.3.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    ),
    ArrowRight: (p) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
            <path d="M4 12h16M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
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
    const courseNameVal = course.courseName || course.title;
    const codeVal = course.courseCode || course.sectionCode || course.code;
    return (
        <button
            type="button"
            className={`dash-card dash-accent-${ACCENTS[index % ACCENTS.length]}`}
            onClick={onClick}
        >
            <div className="dash-card-banner">
                <span className="dash-card-code">{codeVal}</span>
                {course.sectionCode && course.courseCode && (
                    <span className="dash-card-section">Sec {course.sectionCode}</span>
                )}
            </div>
            <div className="dash-card-body">
                <h5 className="dash-card-name">{courseNameVal}</h5>
                <div className="dash-card-meta">
                    {course.instructor && (
                        <span><Icon.ChalkboardUser /> {course.instructor}</span>
                    )}
                    {course.credits != null && (
                        <span><Icon.Hash /> {course.credits} cr</span>
                    )}
                </div>
                {course.schedule && (
                    <div className="dash-card-schedule"><Icon.Clock /> {course.schedule}</div>
                )}
            </div>
        </button>
    );
}

export default function DashboardPage({ setActivePage }) {
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const { announcements, error: announcementsError } = useAnnouncementsContext();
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
        <main className="main-content dash-page">
            <AcademicWarningBanner />

            <header className="dash-header">
                <h2 className="dash-title"><Icon.Layers className="dash-title-icon" /> Dashboard</h2>
                <p className="dash-subtitle">Your courses, announcements, and what's coming up.</p>
            </header>

            {/* Courses Grid */}
            <section className="dash-widget-box dash-section">
                <div className="dash-section-head">
                    <h3 className="dash-section-title">
                        <Icon.Cap className="dash-section-icon" /> My Courses
                        <span className="dash-count-pill">{courses.length}</span>
                    </h3>
                </div>

                {isLoading && <p className="dash-muted-text">Loading courses...</p>}
                {error && <p className="dash-error-text">Error loading courses: {error}</p>}

                {!isLoading && !error && (
                    courses.length === 0 ? (
                        <EmptyState
                            icon={<Icon.CalendarOff />}
                            title="No courses found."
                            hint="Once you're enrolled in courses this semester, they'll show up here."
                        />
                    ) : (
                        <div className="dash-card-grid">
                            {courses.map((course, index) => (
                                <CourseCard
                                    key={course.enrollmentId || index}
                                    course={course}
                                    index={index}
                                    onClick={() => {
                                        if (setActivePage) {
                                            setActivePage('course-detail', { enrollmentId: course.enrollmentId });
                                        }
                                    }}
                                />
                            ))}
                        </div>
                    )
                )}
            </section>

            {/* Announcements and Upcoming Events Widgets */}
            <div className="dash-widgets-row">
                <section className="dash-widget-box dash-side-widget">
                    <h4 className="dash-widget-title"><Icon.Bell /> Announcements</h4>
                    <div className="dash-widget-content">
                        {announcementsError && <p className="dash-error-text">Couldn't load announcements.</p>}
                        {!announcementsError && announcements?.length === 0 && (
                            <EmptyState icon={<Icon.BellOff />} title="No announcements yet." />
                        )}
                        {!announcementsError &&
                            announcements?.map((item, i) => (
                                <div className="dash-list-item" key={i}>
                                    <strong>
                                        {item.title}
                                        {!item.isRead && (
                                            <span
                                                aria-label="Unread"
                                                style={{
                                                    display: 'inline-block',
                                                    width: '6px',
                                                    height: '6px',
                                                    borderRadius: '50%',
                                                    backgroundColor: '#645067',
                                                    marginLeft: '6px',
                                                }}
                                            />
                                        )}
                                    </strong>
                                    <span className="dash-muted-text">{formatRelativeTime(item.createdAt)}</span>
                                </div>
                            ))}
                        <a
                            href="#"
                            className="dash-widget-link"
                            onClick={(e) => {
                                e.preventDefault();
                                if (setActivePage) setActivePage('Notifications');
                            }}
                        >
                            Go to announcements <Icon.ArrowRight />
                        </a>
                    </div>
                </section>

                <section className="dash-widget-box dash-side-widget">
                    <h4 className="dash-widget-title"><Icon.CalendarClock /> Upcoming Events</h4>
                    <div className="dash-widget-content">
                        {eventsError && <p className="dash-error-text">Couldn't load events.</p>}
                        {!eventsError && upcomingEvents?.length === 0 && (
                            <EmptyState icon={<Icon.CalendarOff />} title="Nothing coming up." />
                        )}
                        {!eventsError &&
                            upcomingEvents?.map((evt, i) => (
                                <div className="dash-list-item" key={i}>
                                    <strong>{evt.title}</strong>
                                    <span className="dash-muted-text">
                                        {evt.courseCode} · {formatEventWhen(evt.start)}
                                    </span>
                                </div>
                            ))}
                        <a
                            href="#"
                            className="dash-widget-link"
                            onClick={(e) => {
                                e.preventDefault();
                                if (setActivePage) setActivePage('calendar');
                            }}
                        >
                            Go to calendar <Icon.ArrowRight />
                        </a>
                    </div>
                </section>
            </div>
        </main>
    );
}
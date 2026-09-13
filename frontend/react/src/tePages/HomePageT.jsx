import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useAnnouncements } from '../utils/useAnnouncements';
import { useInstructorCalendarEvents } from '../utils/useInstructorCalendarEvents';
import { formatRelativeTime } from '../utils/time';
import '../pages/HomePage.css';

const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear()
        && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
}

function dueStatus(dueDate, today) {
    const dueDay = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
    const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffDays = Math.round((dueDay - todayDay) / 86400000);

    if (diffDays < 0) return { label: 'Overdue', tone: 'overdue' };
    if (diffDays === 0) return { label: 'Due Today', tone: 'today' };
    if (diffDays === 1) return { label: 'Due Tomorrow', tone: 'soon' };
    return { label: `Due in ${diffDays}d`, tone: 'later' };
}

function StatCard({ icon, label, value, hint }) {
    return (
        <div className="home-stat-card">
            <div className="home-stat-icon"><i className={`fa-solid ${icon}`}></i></div>
            <div className="home-stat-body">
                <span className="home-stat-value">{value}</span>
                <span className="home-stat-label">{label}</span>
                {hint && <span className="home-stat-hint">{hint}</span>}
            </div>
        </div>
    );
}

function EmptyRow({ text }) {
    return <p className="home-empty-row">{text}</p>;
}

// Same dedicated layout as the student/coordinator Home pages' NextClassCard -
// "date + time + course name" doesn't fit on one tight value line the way a
// plain count does.
function NextClassCard({ loading, nextClass, courseName }) {
    return (
        <div className="home-stat-card home-next-class-card">
            <div className="home-stat-icon"><i className="fa-solid fa-clock"></i></div>
            <div className="home-stat-body">
                <span className="home-stat-label">Next Class</span>
                {loading ? (
                    <span className="home-stat-value">—</span>
                ) : nextClass ? (
                    <>
                        <span className="home-next-class-course">
                            {courseName ? `${nextClass.courseCode} · ${courseName}` : nextClass.courseCode}
                        </span>
                        <span className="home-next-class-when">
                            {new Date(nextClass.start).toLocaleDateString('en-GB', {
                                weekday: 'short', day: 'numeric', month: 'short',
                            })}{' · '}
                            {new Date(nextClass.start).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                            {'–'}
                            {new Date(nextClass.end).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </>
                ) : (
                    <span className="home-stat-hint">Nothing scheduled</span>
                )}
            </div>
        </div>
    );
}

export default function HomePageT() {
    const { currentUser: instructor } = useAuth();
    const { announcements, error: announcementsError } = useAnnouncements();
    const { events, loading: eventsLoading, error: eventsError } = useInstructorCalendarEvents();

    const [courses, setCourses] = useState([]);
    const [coursesLoading, setCoursesLoading] = useState(true);
    const [openAnnouncement, setOpenAnnouncement] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function loadCourses() {
            try {
                const res = await apiFetch('/api/instructors/me/my-courses', { method: 'GET' });
                if (!res.ok) throw new Error(`Status: ${res.status}`);
                const data = await res.json();
                if (!cancelled) setCourses(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error('Error fetching instructor courses:', err);
            } finally {
                if (!cancelled) setCoursesLoading(false);
            }
        }

        loadCourses();
        return () => {
            cancelled = true;
        };
    }, []);

    const now = useMemo(() => new Date(), []);

    const totalStudents = useMemo(
        () => courses.reduce((sum, c) => sum + (c.enrolledStudentCount ?? 0), 0),
        [courses]
    );

    const todaysClasses = useMemo(
        () => events
            .filter((e) => e.type === 'SectionMeeting' && isSameDay(new Date(e.start), now))
            .sort((a, b) => new Date(a.start) - new Date(b.start)),
        [events, now]
    );

    const nextClass = useMemo(
        () => events.find((e) => e.type === 'SectionMeeting' && new Date(e.start) > now) || null,
        [events, now]
    );

    const upcomingDeadlines = useMemo(
        () => events
            .filter((e) => e.type !== 'SectionMeeting' && new Date(e.start) >= now)
            .slice(0, 5),
        [events, now]
    );

    const nextClassCourseName = useMemo(
        () => nextClass ? courses.find((c) => c.courseCode === nextClass.courseCode)?.courseName : null,
        [nextClass, courses]
    );

    const firstName = instructor?.firstName || 'there';
    const todayLabel = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

    return (
        <main className="content home-page">
            <div className="home-hero">
                <img src="/assets/home.png" alt="" className="home-hero-img" />
                <div className="home-hero-overlay">
                    <span className="home-hero-eyebrow">{todayLabel}</span>
                    <h1 className="home-hero-title">Welcome back, {firstName}</h1>
                    <p className="home-hero-sub">
                        {instructor?.departmentName ? `${instructor.departmentName} · ` : ''}
                        Here's what's happening today.
                    </p>
                </div>
            </div>

            {/* Quick stats */}
            <div className="home-stats-row">
                <StatCard
                    icon="fa-chalkboard"
                    label="My Sections"
                    value={coursesLoading ? '—' : `${courses.length}`}
                    hint={`Section${courses.length === 1 ? '' : 's'} you teach this semester`}
                />
                <StatCard
                    icon="fa-user-graduate"
                    label="Total Students"
                    value={coursesLoading ? '—' : `${totalStudents}`}
                    hint="Across your sections"
                />
                <NextClassCard
                    loading={eventsLoading}
                    nextClass={nextClass}
                    courseName={nextClassCourseName}
                />
            </div>

            {/* Widgets */}
            <div className="home-widgets-row">

                <section className="home-widget-box">
                    <h3 className="home-widget-title"><i className="fa-solid fa-calendar-day"></i> Today's Schedule</h3>
                    {eventsError && <p className="home-error-text">Couldn't load your schedule.</p>}
                    {!eventsError && !eventsLoading && todaysClasses.length === 0 && (
                        <EmptyRow text="No classes scheduled for today." />
                    )}
                    {!eventsError && (
                        <div className="home-timeline">
                            {todaysClasses.map((evt, i) => (
                                <div className="home-timeline-item" key={i}>
                                    <span className="home-timeline-time">
                                        {new Date(evt.start).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    <div className="home-timeline-dot" />
                                    <div className="home-timeline-body">
                                        <strong>{evt.title}</strong>
                                        <span className="home-muted-text">
                                            {DAY_ABBR[new Date(evt.start).getDay()]} · until{' '}
                                            {new Date(evt.end).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="home-widget-box">
                    <h3 className="home-widget-title"><i className="fa-solid fa-list-check"></i> Upcoming Deadlines</h3>
                    {eventsError && <p className="home-error-text">Couldn't load deadlines.</p>}
                    {!eventsError && !eventsLoading && upcomingDeadlines.length === 0 && (
                        <EmptyRow text="Nothing due soon." />
                    )}
                    {!eventsError && upcomingDeadlines.map((evt, i) => {
                        const status = dueStatus(new Date(evt.start), now);
                        return (
                            <div className="home-deadline-item" key={i}>
                                <div className="home-deadline-body">
                                    <strong>{evt.title}</strong>
                                    <span className="home-muted-text">{evt.courseCode}</span>
                                </div>
                                <span className={`home-tag home-tag-${status.tone}`}>{status.label}</span>
                            </div>
                        );
                    })}
                </section>

                <section className="home-widget-box">
                    <h3 className="home-widget-title"><i className="fa-solid fa-bullhorn"></i> Recent Announcements</h3>
                    {announcementsError && <p className="home-error-text">Couldn't load announcements.</p>}
                    {!announcementsError && announcements.length === 0 && (
                        <EmptyRow text="No announcements yet." />
                    )}
                    {!announcementsError && announcements.slice(0, 4).map((item, i) => (
                        <button
                            type="button"
                            className="home-announcement-item"
                            key={item.id ?? i}
                            onClick={() => setOpenAnnouncement(item)}
                        >
                            <strong>{item.title}</strong>
                            <span className="home-muted-text">{formatRelativeTime(item.createdAt)}</span>
                        </button>
                    ))}
                </section>

            </div>

            {openAnnouncement && (
                <div className="home-announcement-modal-overlay" onClick={() => setOpenAnnouncement(null)}>
                    <div className="home-announcement-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="home-announcement-modal-header">
                            <h2 className="home-announcement-modal-title">{openAnnouncement.title}</h2>
                            <button
                                type="button"
                                className="home-announcement-modal-close"
                                onClick={() => setOpenAnnouncement(null)}
                                aria-label="Close"
                            >
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                        <div className="home-announcement-modal-meta">
                            {openAnnouncement.authorName && (
                                <span><i className="fa-solid fa-user"></i> {openAnnouncement.authorName}</span>
                            )}
                            <span><i className="fa-solid fa-bullhorn"></i> {openAnnouncement.scopeLabel || '—'}</span>
                            <span><i className="fa-solid fa-clock"></i> {formatRelativeTime(openAnnouncement.createdAt)}</span>
                        </div>
                        <p className="home-announcement-modal-content">{openAnnouncement.content}</p>
                    </div>
                </div>
            )}
        </main>
    );
}

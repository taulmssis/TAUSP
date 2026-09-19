import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useAnnouncementsContext } from '../context/AnnouncementsContext';
import { useInstructorCalendarEvents } from '../utils/useInstructorCalendarEvents';
import { formatRelativeTime } from '../utils/time';
import WeeklyCalendar from './WeeklyCalendar';
import AnnouncementModal from './AnnouncementModal';
import '../pages/HomePage.css';
import './StaffHome.css';

// Home page shared by the instructor (HomePageT) and coordinator (HomePageC) portals -
// the two were line-for-line copies apart from wording, so they now both render this.
//
// Layout: hero + three stat cards, then a two-column body - a weekly timetable on the
// left, Recent Announcements over Upcoming Deadlines on the right.

const DETAILS_PAGE = { instructor: 'CourseDetailsT', coordinator: 'CourseDetailsC' };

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

// "date + time + course name" doesn't fit on one tight value line the way a plain
// count does, so this gets its own left-aligned, multi-line body.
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

export default function StaffHomePage({ role, setActivePage }) {
    const { currentUser } = useAuth();
    const {
        announcements,
        error: announcementsError,
        markAsRead,
    } = useAnnouncementsContext();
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
                console.error(`Error fetching ${role} courses:`, err);
            } finally {
                if (!cancelled) setCoursesLoading(false);
            }
        }

        loadCourses();
        return () => {
            cancelled = true;
        };
    }, [role]);

    const now = useMemo(() => new Date(), []);

    const totalStudents = useMemo(
        () => courses.reduce((sum, c) => sum + (c.enrolledStudentCount ?? 0), 0),
        [courses]
    );

    const courseByCode = useMemo(() => {
        const map = {};
        courses.forEach((c) => {
            // Fallback lookup for events without a sectionID: if a course has more than
            // one section, the first one wins.
            if (!(c.courseCode in map)) map[c.courseCode] = c;
        });
        return map;
    }, [courses]);

    const courseBySectionId = useMemo(() => {
        const map = {};
        courses.forEach((c) => { map[c.id] = c; });
        return map;
    }, [courses]);

    // Calendar events carry the exact section they belong to; the course code alone is
    // only used as a fallback.
    const courseForEvent = (evt) =>
        (evt.sectionID != null ? courseBySectionId[evt.sectionID] : null) || courseByCode[evt.courseCode];

    const courseNames = useMemo(() => {
        const map = {};
        Object.entries(courseByCode).forEach(([code, c]) => {
            map[code] = c.courseName;
        });
        return map;
    }, [courseByCode]);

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

    const todaysClassCount = useMemo(
        () => events.filter((e) => e.type === 'SectionMeeting' && isSameDay(new Date(e.start), now)).length,
        [events, now]
    );

    // Jump to the course a calendar block / deadline belongs to.
    const openCourseFor = (evt) => {
        const course = courseForEvent(evt);
        if (course && setActivePage) setActivePage(DETAILS_PAGE[role], { sectionId: course.id });
    };

    const handleOpenAnnouncement = (item) => {
        if (!item.isRead) markAsRead(item.id);
        setOpenAnnouncement({ ...item, isRead: true });
    };

    const firstName = currentUser?.firstName || 'there';
    const todayLabel = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

    return (
        <main className="content home-page">
            <div className="home-hero">
                <img src="/assets/home.png" alt="" className="home-hero-img" />
                <div className="home-hero-overlay">
                    <span className="home-hero-eyebrow">{todayLabel}</span>
                    <h1 className="home-hero-title">Welcome back, {firstName}</h1>
                    <p className="home-hero-sub">
                        {currentUser?.departmentName ? `${currentUser.departmentName} · ` : ''}
                        {eventsLoading
                            ? "Here's what's happening today."
                            : todaysClassCount > 0
                                ? `You have ${todaysClassCount} class${todaysClassCount === 1 ? '' : 'es'} today.`
                                : 'No classes today.'}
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
                    courseName={nextClass ? courseNames[nextClass.courseCode] : null}
                />
            </div>

            <div className="sh-main-grid">
                <WeeklyCalendar
                    events={events}
                    loading={eventsLoading}
                    error={eventsError}
                    courseNames={courseNames}
                    onEventClick={setActivePage ? openCourseFor : undefined}
                />

                <div className="sh-side-col">
                    <section className="home-widget-box">
                        <h3 className="home-widget-title"><i className="fa-solid fa-bullhorn"></i> Recent Announcements</h3>
                        {announcementsError && <p className="home-error-text">Couldn't load announcements.</p>}
                        {!announcementsError && announcements.length === 0 && (
                            <EmptyRow text="No announcements yet." />
                        )}
                        {!announcementsError && announcements.slice(0, 4).map((item) => (
                            <button
                                type="button"
                                className="home-announcement-item"
                                key={item.id}
                                onClick={() => handleOpenAnnouncement(item)}
                            >
                                <strong className="sh-ann-title">
                                    {!item.isRead && <span className="sh-unread-dot" aria-label="Unread" />}
                                    {item.title}
                                </strong>
                                <span className="home-muted-text">{formatRelativeTime(item.createdAt)}</span>
                            </button>
                        ))}
                    </section>

                    <section className="home-widget-box">
                        <h3 className="home-widget-title"><i className="fa-solid fa-list-check"></i> Upcoming Deadlines</h3>
                        {eventsError && <p className="home-error-text">Couldn't load deadlines.</p>}
                        {!eventsError && !eventsLoading && upcomingDeadlines.length === 0 && (
                            <EmptyRow text="Nothing due soon." />
                        )}
                        {!eventsError && upcomingDeadlines.map((evt, i) => {
                            const status = dueStatus(new Date(evt.start), now);
                            const clickable = setActivePage && courseForEvent(evt);
                            const Tag = clickable ? 'button' : 'div';
                            return (
                                <Tag
                                    className={`home-deadline-item ${clickable ? 'sh-deadline-clickable' : ''}`}
                                    key={i}
                                    {...(clickable ? { type: 'button', onClick: () => openCourseFor(evt) } : {})}
                                >
                                    <div className="home-deadline-body">
                                        <strong>{evt.title}</strong>
                                        <span className="home-muted-text">{evt.courseCode}</span>
                                    </div>
                                    <span className={`home-tag home-tag-${status.tone}`}>{status.label}</span>
                                </Tag>
                            );
                        })}
                    </section>
                </div>
            </div>

            <AnnouncementModal item={openAnnouncement} onClose={() => setOpenAnnouncement(null)} />
        </main>
    );
}

import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAnnouncementsContext } from '../context/AnnouncementsContext';
import { useCalendarEvents } from '../utils/useCalendarEvents';
import { useDashboardCourses } from '../utils/useDashboardCourses';
import { formatRelativeTime } from '../utils/time';
import WeeklyCalendar from '../components/WeeklyCalendar';
import AnnouncementModal from '../components/AnnouncementModal';
import './HomePage.css';
import '../components/StaffHome.css';

// Student Home - laid out like the instructor/coordinator Home (StaffHomePage):
// hero + three stat cards, then a weekly timetable on the left with Recent
// Announcements over Upcoming Deadlines on the right. The timetable, modal and
// the sh-* layout styles are the shared components from the staff pages.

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

// A dedicated layout instead of squeezing this into the generic StatCard -
// "date + time + course name" doesn't fit on one tight value line the way a
// GPA number or a credit total does, so this gets its own left-aligned,
// two-line body.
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

export default function HomePage({ setActivePage }) {
    const { currentUser: student } = useAuth();
    const {
        announcements,
        error: announcementsError,
        markAsRead,
    } = useAnnouncementsContext();
    const { events, loading: eventsLoading, error: eventsError } = useCalendarEvents();
    const { courses, loading: coursesLoading } = useDashboardCourses();
    const [openAnnouncement, setOpenAnnouncement] = useState(null);

    const now = useMemo(() => new Date(), []);

    const totalCredits = useMemo(
        () => courses.reduce((sum, c) => sum + (c.credits ?? 0), 0),
        [courses]
    );

    const courseByCode = useMemo(() => {
        const map = {};
        courses.forEach((c) => {
            if (!(c.courseCode in map)) map[c.courseCode] = c;
        });
        return map;
    }, [courses]);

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

    // The enrollment a calendar block / deadline belongs to: match on the exact section
    // first (a course code alone can't tell two enrollments apart), course code as fallback.
    const courseForEvent = (evt) =>
        (evt.sectionID != null ? courses.find((c) => c.sectionID === evt.sectionID) : null)
        || courseByCode[evt.courseCode];

    // Jump to the course a calendar block / deadline belongs to.
    const openCourseFor = (evt) => {
        const course = courseForEvent(evt);
        if (course && setActivePage) setActivePage('course-detail', { enrollmentId: course.enrollmentId });
    };

    const handleOpenAnnouncement = (item) => {
        if (!item.isRead) markAsRead(item.id);
        setOpenAnnouncement({ ...item, isRead: true });
    };

    const firstName = student?.firstName || 'there';
    const todayLabel = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

    return (
        <main className="content home-page">
            <div className="home-hero">
                <img src="/assets/home.png" alt="" className="home-hero-img" />
                <div className="home-hero-overlay">
                    <span className="home-hero-eyebrow">{todayLabel}</span>
                    <h1 className="home-hero-title">Welcome back, {firstName}</h1>
                    <p className="home-hero-sub">
                        {student?.departmentName ? `${student.departmentName} · ` : ''}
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
                    icon="fa-chart-line"
                    label="Academic Standing"
                    value={student?.currentCGPA != null ? Number(student.currentCGPA).toFixed(2) : '—'}
                    hint={student?.currentCGPA != null ? 'Current CGPA' : 'Not available yet'}
                />
                <StatCard
                    icon="fa-book"
                    label="This Semester"
                    value={coursesLoading ? '—' : `${totalCredits}`}
                    hint={`Enrolled Credits · ${courses.length} course${courses.length === 1 ? '' : 's'}`}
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
                        {!announcementsError && announcements.slice(0, 4).map((item, i) => (
                            <button
                                type="button"
                                className="home-announcement-item"
                                key={item.id ?? i}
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

            <AnnouncementModal
                item={openAnnouncement}
                onClose={() => setOpenAnnouncement(null)}
                hideAdminAuthor={false}
            />
        </main>
    );
}

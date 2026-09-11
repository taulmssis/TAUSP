import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

// Same deterministic per-course accent as DashboardPage.jsx / RegistrationPage.jsx -
// kept in sync so a course's little color dot here matches its card color
// everywhere else in the portal, instead of introducing a fourth color scheme.
const ACCENTS = ['purple', 'teal', 'blue', 'yellow', 'cyan', 'rose', 'indigo'];
function accentFor(key) {
    const str = String(key || '');
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    return ACCENTS[hash % ACCENTS.length];
}

export default function Sidebar({ activePage, setActivePage }) {
    // All dropdowns default to CLOSED (compressed) when the user logs in
    const [isDashboardOpen, setIsDashboardOpen] = useState(false);
    const [isMyCoursesOpen, setIsMyCoursesOpen] = useState(false);
    const [openCourseId, setOpenCourseId] = useState(null); // Tracks which course submenu is open
    const [isMobileOpen, setIsMobileOpen] = useState(false);

    const [courses, setCourses] = useState([]);
    const { currentUser: student } = useAuth();

    useEffect(() => {
        let cancelled = false;

        apiFetch('/api/students/me/dashboard/courses', { method: 'GET' })
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (cancelled) return;
                const courseList = Array.isArray(data) ? data : data.courses || [];
                setCourses(courseList);
            })
            .catch(() => {
                if (!cancelled) setCourses([]);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const handleNavClick = (page) => {
        setActivePage(page);
        setIsMobileOpen(false); // Close mobile drawer on selection
    };

    const handleCourseClick = (course) => {
        setActivePage('course-detail', { enrollmentId: course.enrollmentId });
        setIsMobileOpen(false);
    };

    const handleGradesClick = (course) => {
        setActivePage('course-detail-grades', { enrollmentId: course.enrollmentId });
        setIsMobileOpen(false);
    };

    const toggleCourseSubmenu = (courseId, e) => {
        e.stopPropagation();
        setOpenCourseId(openCourseId === courseId ? null : courseId);
    };

    const initials = student
        ? `${student.firstName?.[0] ?? ''}${student.lastName?.[0] ?? ''}`
        : '--';

    return (
        <>
            {/* Mobile Toggle Button */}
            <button
                type="button"
                className="mobile-menu-toggle"
                onClick={() => setIsMobileOpen(!isMobileOpen)}
            >
                <i className={`fa-solid ${isMobileOpen ? 'fa-xmark' : 'fa-bars'}`} style={{ marginRight: '8px' }}></i>
                Navigation Menu
            </button>

            <aside className={`sidebar sb-page ${isMobileOpen ? 'mobile-expanded' : ''}`}>
                <div className="widget-box sb-panel">

                    {/* Mini profile card - a bit of personality at the top instead of
              jumping straight into a plain "Navigation" label. */}
                    {student && (
                        <div className="sb-profile">
                            <div className="sb-profile-avatar">{initials}</div>
                            <div className="sb-profile-info">
                                <span className="sb-profile-name">{student.firstName} {student.lastName}</span>
                                <span className="sb-profile-sub">
                                    {student.isGraduated ? 'Graduated' : student.yearOfStudy ? `Year ${student.yearOfStudy}` : student.departmentName}
                                </span>
                            </div>
                        </div>
                    )}

                    <span className="block-title sb-group-label">Navigation</span>

                    {/* HOME */}
                    <a
                        href="#"
                        className={`nav-item sb-nav-item ${activePage === 'home' ? 'active' : ''}`}
                        onClick={(e) => { e.preventDefault(); handleNavClick('home'); }}
                    >
                        <i className="fa-solid fa-house sb-nav-icon"></i>
                        Home
                    </a>

                    {/* DASHBOARD (Collapsible - Compressed by Default) */}
                    <div>
                        <a
                            href="#"
                            className={`nav-item sb-nav-item ${activePage === 'dashboard' ? 'active' : ''}`}
                            onClick={(e) => {
                                e.preventDefault();
                                setIsDashboardOpen(!isDashboardOpen);
                                setActivePage('dashboard');
                            }}
                        >
                            <i className="fa-solid fa-gauge-high sb-nav-icon"></i>
                            Dashboard
                            <i className={`fa-solid fa-chevron-right sb-caret ${isDashboardOpen ? 'sb-caret-open' : ''}`}></i>
                        </a>

                        {/* DASHBOARD SUBMENU */}
                        {isDashboardOpen && (
                            <div className="submenu sb-submenu" style={{ display: 'block' }}>

                                {/* MY COURSES (Collapsible - Compressed by Default) */}
                                <div>
                                    <a
                                        href="#"
                                        className={`nav-item sub-item sb-nav-item sb-sub-item ${activePage === 'my-courses' ? 'active' : ''}`}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            setIsMyCoursesOpen(!isMyCoursesOpen);
                                            handleNavClick('my-courses');
                                        }}
                                    >
                                        <i className="fa-solid fa-book-open sb-nav-icon"></i>
                                        My courses
                                        {courses.length > 0 && <span className="sb-count-pill">{courses.length}</span>}
                                        <i className={`fa-solid fa-chevron-right sb-caret ${isMyCoursesOpen ? 'sb-caret-open' : ''}`}></i>
                                    </a>

                                    {/* COURSES LIST */}
                                    {isMyCoursesOpen && (
                                        <div className="sb-submenu">
                                            {courses.length === 0 ? (
                                                <span className="nav-item sub-item sb-nav-item sb-sub-item muted-text sb-empty" style={{ cursor: 'default' }}>
                                                    No enrolled courses
                                                </span>
                                            ) : (
                                                courses.map((course) => {
                                                    const courseId = course.enrollmentId;
                                                    const courseName = course.courseName || course.title;
                                                    const isCourseOpen = openCourseId === courseId;

                                                    return (
                                                        <div key={courseId}>
                                                            {/* INDIVIDUAL COURSE */}
                                                            <a
                                                                href="#"
                                                                className="nav-item sub-item sb-nav-item sb-sub-item sb-course-item"
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    handleCourseClick(course);
                                                                }}
                                                            >
                                                                <span
                                                                    className={`sb-course-dot sb-accent-${accentFor(course.sectionCode || courseName)}`}
                                                                    onClick={(e) => toggleCourseSubmenu(courseId, e)}
                                                                    title="Toggle grades"
                                                                ></span>
                                                                <span className="sb-course-name">{courseName}</span>
                                                                <i
                                                                    className={`fa-solid fa-chevron-right sb-caret sb-caret-small ${isCourseOpen ? 'sb-caret-open' : ''}`}
                                                                    onClick={(e) => toggleCourseSubmenu(courseId, e)}
                                                                ></i>
                                                            </a>

                                                            {/* COURSE SUBMENU: GRADES ONLY */}
                                                            {isCourseOpen && (
                                                                <div className="sb-submenu sb-submenu-deep">
                                                                    <a
                                                                        href="#"
                                                                        className="nav-item sub-item sb-nav-item sb-sub-item"
                                                                        onClick={(e) => {
                                                                            e.preventDefault();
                                                                            handleGradesClick(course);
                                                                        }}
                                                                    >
                                                                        <i className="fa-solid fa-square-check sb-nav-icon sb-nav-icon-small"></i>
                                                                        Grades
                                                                    </a>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    )}
                                </div>

                            </div>
                        )}
                    </div>

                    <span className="block-title sb-group-label sb-group-label-spaced">Quick Links</span>

                    {/* ENROLLMENT (Opens in external website/new tab) */}
                    <a
                        href="/registration.html"
                        target="_blank"
                        rel="noreferrer"
                        className="nav-item sb-nav-item"
                        onClick={() => setIsMobileOpen(false)}
                    >
                        <i className="fa-solid fa-graduation-cap sb-nav-icon"></i>
                        Enrollment
                        <i className="fa-solid fa-arrow-up-right-from-square sb-ext-icon"></i>
                    </a>

                    {/* SUPPORT (Opens in external website/new tab) */}
                    <a
                        href="/support.html"
                        target="_blank"
                        rel="noreferrer"
                        className="nav-item sb-nav-item"
                        onClick={() => setIsMobileOpen(false)}
                    >
                        <i className="fa-solid fa-life-ring sb-nav-icon"></i>
                        Support
                        <i className="fa-solid fa-arrow-up-right-from-square sb-ext-icon"></i>
                    </a>

                </div>
            </aside>
        </>
    );
}

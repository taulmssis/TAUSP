import React, { useState, useEffect, useRef, useMemo } from 'react';
import { logoutUser } from '../utils/auth';
import { useAuth } from '../context/AuthContext';
import { useDashboardCourses } from '../utils/useDashboardCourses';
import NotificationBell from './NotificationBell';
import './Topbar.css';

const SUPPORT_TOPICS = [
    { id: 1, question: 'How do I reset my account password?' },
    { id: 2, question: 'Who do I contact regarding enrollment issues?' },
    { id: 3, question: 'What are the IT Helpdesk working hours?' },
];

export default function Topbar({ setActivePage }) {
    const { currentUser: student, loading } = useAuth();
    const { courses } = useDashboardCourses();

    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearchFocused, setIsSearchFocused] = useState(false);

    const topbarRef = useRef(null);

    // Close dropdowns when clicking outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (
                topbarRef.current &&
                !topbarRef.current.contains(event.target)
            ) {
                setIsNotifOpen(false);
                setIsProfileOpen(false);
                setIsSearchFocused(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const searchResults = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return null;

        const matchedCourses = courses
            .filter((c) => (c.courseName || '').toLowerCase().includes(q) || (c.courseCode || '').toLowerCase().includes(q))
            .slice(0, 4);

        const instructorNames = [...new Set(
            courses.filter((c) => c.instructor).map((c) => c.instructor)
        )];
        const matchedInstructors = instructorNames
            .filter((name) => name.toLowerCase().includes(q))
            .slice(0, 4)
            .map((name) => ({ name, course: courses.find((c) => c.instructor === name) }));

        const matchedSupport = SUPPORT_TOPICS
            .filter((t) => t.question.toLowerCase().includes(q))
            .slice(0, 4);

        return { matchedCourses, matchedInstructors, matchedSupport };
    }, [searchQuery, courses]);

    const hasResults = searchResults && (
        searchResults.matchedCourses.length > 0 ||
        searchResults.matchedInstructors.length > 0 ||
        searchResults.matchedSupport.length > 0
    );

    const closeSearch = () => {
        setIsSearchFocused(false);
        setSearchQuery('');
    };

    // Display name
    const displayName = loading
        ? 'Loading...'
        : student
            ? `${student.firstName} ${student.lastName}`
            : 'Unknown Student';

    // Initials
    const initials = student
        ? `${student.firstName?.[0] ?? ''}${student.lastName?.[0] ?? ''}`
        : '--';

    return (
        <header className="topbar" ref={topbarRef}>

            {/* LEFT SIDE: Logo redirects to Home */}
            <div className="topbar-left">
                <a
                    href="#"
                    onClick={(e) => {
                        e.preventDefault();
                        setActivePage('home');
                    }}
                >
                    <img
                        src="/assets/tau-logo.png"
                        alt="TAU Logo"
                        className="logo"
                    />
                </a>
            </div>

            {/* CENTER: Global search across enrolled courses, their instructors,
          and the support FAQ */}
            <div className="topbar-center">
                <div className="tb-search-wrap">
                    <i className="fa-solid fa-magnifying-glass tb-search-icon"></i>
                    <input
                        type="text"
                        className="tb-search-input"
                        placeholder="Search courses, instructors, or support..."
                        value={searchQuery}
                        onFocus={() => setIsSearchFocused(true)}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="tb-search-clear"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                        >
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    )}

                    {isSearchFocused && searchQuery && (
                        <div className="tb-search-dropdown">
                            {!hasResults && (
                                <div className="tb-search-empty">No matches for "{searchQuery}".</div>
                            )}

                            {searchResults.matchedCourses.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">Courses</div>
                                    {searchResults.matchedCourses.map((c) => (
                                        <a
                                            key={c.enrollmentId}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                closeSearch();
                                                setActivePage('course-detail', { enrollmentId: c.enrollmentId });
                                            }}
                                        >
                                            <i className="fa-solid fa-book tb-search-result-icon"></i>
                                            <span>
                                                <strong>{c.courseCode}</strong>
                                                <span className="tb-search-result-sub"> {c.courseName}</span>
                                            </span>
                                        </a>
                                    ))}
                                </>
                            )}

                            {searchResults.matchedInstructors.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">Instructors</div>
                                    {searchResults.matchedInstructors.map(({ name, course }) => (
                                        <a
                                            key={name}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                closeSearch();
                                                if (course) setActivePage('course-detail', { enrollmentId: course.enrollmentId });
                                            }}
                                        >
                                            <i className="fa-solid fa-chalkboard-user tb-search-result-icon"></i>
                                            <span>
                                                <strong>{name}</strong>
                                                {course && <span className="tb-search-result-sub"> Instructor of {course.courseCode}</span>}
                                            </span>
                                        </a>
                                    ))}
                                </>
                            )}

                            {searchResults.matchedSupport.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">Support</div>
                                    {searchResults.matchedSupport.map((t) => (
                                        <a
                                            key={t.id}
                                            href="/support.html"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="tb-search-result"
                                            onClick={closeSearch}
                                        >
                                            <i className="fa-solid fa-circle-question tb-search-result-icon"></i>
                                            <span>{t.question}</span>
                                        </a>
                                    ))}
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* RIGHT SIDE: Notifications and Profile Dropdowns */}
            <div className="topbar-right">

                {/* Notification bell: unread only; read items leave the bell but stay on the
                    Notifications page */}
                <NotificationBell
                    open={isNotifOpen}
                    onToggle={() => {
                        setIsNotifOpen(!isNotifOpen);
                        setIsProfileOpen(false);
                    }}
                    onClose={() => setIsNotifOpen(false)}
                    setActivePage={setActivePage}
                    notificationsPage="Notifications"
                    hideAdminAuthor={false}
                />

                {/* Student name */}
                <span className="user-name">
                    {displayName}
                </span>

                {/* Initials */}
                <div className="profile-circle">
                    {initials}
                </div>

                {/* Profile dropdown */}
                <div className="dropdown">

                    <button
                        className="dropdown-toggle-btn"
                        type="button"
                        onClick={() => {
                            setIsProfileOpen(!isProfileOpen);
                            setIsNotifOpen(false);
                        }}
                    >
                        ▼
                    </button>

                    {isProfileOpen && (
                        <div className="custom-dropdown-menu profile-menu">

                            <a
                                className="dropdown-item"
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setIsProfileOpen(false);
                                    setActivePage('profile');
                                }}
                            >
                                Profile
                            </a>

                            <div className="dropdown-divider" />

                            <a
                                className="dropdown-item"
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setIsProfileOpen(false);
                                    logoutUser();
                                }}
                            >
                                Log Out
                            </a>

                        </div>
                    )}

                </div>

            </div>
        </header>
    );
}

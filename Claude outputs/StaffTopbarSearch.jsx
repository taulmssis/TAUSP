import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { apiFetch } from '../utils/api';
import './Topbar.css';

// Global topbar search for instructor + coordinator - same look and behaviour as the
// student/admin topbar search (tb-search-* styles from Topbar.css), scoped to what each
// role can actually open:
//
//   instructor  -> pages, own sections, students enrolled in own sections
//   coordinator -> pages, own sections, department sections, department students
//
// The data is fetched lazily the first time the box is focused (not on every page load),
// once per topbar mount. Every fetch is best-effort - a failed group just shows no results.

const MAX_PER_GROUP = 4;

const PAGES = {
    instructor: [
        { page: 'HomePageT', label: 'Home', icon: 'fa-house' },
        { page: 'MyCoursesT', label: 'My Courses', icon: 'fa-book-open' },
        { page: 'NotificationsT', label: 'Notifications', icon: 'fa-bell' },
        { page: 'ProfilePageT', label: 'Profile', icon: 'fa-user' },
        { page: 'ChangePasswordT', label: 'Change Password', icon: 'fa-key' },
    ],
    coordinator: [
        { page: 'HomePageC', label: 'Home', icon: 'fa-house' },
        { page: 'MyCoursesC', label: 'My Courses', icon: 'fa-book-open' },
        { page: 'SectionManagementC', label: 'Section Management', icon: 'fa-list' },
        { page: 'StudentManagementC', label: 'Student Management', icon: 'fa-user-graduate' },
        { page: 'NotificationsPageC', label: 'Notifications', icon: 'fa-bell' },
        { page: 'ProfilePageC', label: 'Profile', icon: 'fa-user' },
        { page: 'ChangePasswordPageC', label: 'Change Password', icon: 'fa-key' },
    ],
};

const COURSE_DETAILS_PAGE = { instructor: 'CourseDetailsT', coordinator: 'CourseDetailsC' };

const asList = (data) => (Array.isArray(data) ? data : data?.data || []);
const fullName = (p) => `${p.firstName || ''} ${p.lastName || ''}`.trim() || p.name || p.fullName || '';
const includes = (haystack, q) => (haystack || '').toString().toLowerCase().includes(q);

async function fetchList(url) {
    try {
        const res = await apiFetch(url, { method: 'GET' });
        if (!res.ok) return [];
        return asList(await res.json());
    } catch {
        return [];
    }
}

export default function StaffTopbarSearch({ role, setActivePage }) {
    const [query, setQuery] = useState('');
    const [focused, setFocused] = useState(false);
    const [data, setData] = useState({ courses: [], students: [], sections: [] });
    const wrapRef = useRef(null);
    const loadStartedRef = useRef(false);

    const isCoordinator = role === 'coordinator';

    const ensureLoaded = useCallback(async () => {
        if (loadStartedRef.current) return;
        loadStartedRef.current = true;

        const courses = await fetchList('/api/instructors/me/my-courses');

        let students = [];
        let sections = [];

        if (isCoordinator) {
            // A department head sees their whole department, not just their own sections.
            [students, sections] = await Promise.all([
                fetchList('/api/instructors/me/department/students'),
                fetchList('/api/instructors/me/department/sections'),
            ]);
        } else {
            // An instructor only sees students in the sections they teach - one small
            // request per section.
            const perSection = await Promise.all(
                courses.map(async (c) => {
                    const list = await fetchList(`/api/instructors/me/my-courses/${c.id}/students`);
                    return list.map((s) => ({ ...s, _course: c }));
                })
            );
            students = perSection.flat();
        }

        setData({ courses, students, sections });
    }, [isCoordinator]);

    useEffect(() => {
        const onMouseDown = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setFocused(false);
        };
        document.addEventListener('mousedown', onMouseDown);
        return () => document.removeEventListener('mousedown', onMouseDown);
    }, []);

    const closeSearch = () => {
        setFocused(false);
        setQuery('');
    };

    const go = (page, params) => {
        closeSearch();
        setActivePage(page, params);
    };

    const groups = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return null;

        const detailsPage = COURSE_DETAILS_PAGE[role];
        const result = [];

        const pages = PAGES[role]
            .filter((p) => includes(p.label, q))
            .slice(0, MAX_PER_GROUP)
            .map((p) => ({
                key: p.page,
                icon: p.icon,
                title: p.label,
                onSelect: () => go(p.page),
            }));

        const courses = data.courses
            .filter((c) => includes(c.courseCode, q) || includes(c.courseName, q))
            .slice(0, MAX_PER_GROUP)
            .map((c) => ({
                key: `course-${c.id}`,
                icon: 'fa-book',
                title: c.courseCode,
                sub: `${c.courseName || ''}${c.sectionCode ? ` · Sec ${c.sectionCode}` : ''}`,
                onSelect: () => go(detailsPage, { sectionId: c.id }),
            }));

        const students = data.students
            .filter((s) => includes(fullName(s), q) || includes(s.studentNumber, q))
            .slice(0, MAX_PER_GROUP)
            .map((s, i) => ({
                key: `student-${s.id ?? i}`,
                icon: 'fa-user-graduate',
                title: fullName(s) || 'Student',
                sub: isCoordinator
                    ? s.studentNumber
                    : `${s._course?.courseCode || ''}${s.studentNumber ? ` · ${s.studentNumber}` : ''}`,
                // Coordinator: jump to Student Management with the search prefilled.
                // Instructor: open the section the student is in.
                onSelect: isCoordinator
                    ? () => go('StudentManagementC', { q: fullName(s) })
                    : () => go(detailsPage, { sectionId: s._course?.id }),
            }));

        // Department sections only exist for coordinators; skip the ones already listed
        // under "My Courses" so the same section doesn't appear twice.
        const myCourseIds = new Set(data.courses.map((c) => c.id));
        const sections = data.sections
            .filter((s) => !myCourseIds.has(s.id))
            .filter((s) => includes(s.courseName, q) || includes(s.courseCode, q) || includes(s.sectionCode, q))
            .slice(0, MAX_PER_GROUP)
            .map((s) => ({
                key: `section-${s.id}`,
                icon: 'fa-list',
                title: s.courseCode || s.courseName,
                sub: `${s.courseCode ? `${s.courseName || ''} · ` : ''}Sec ${s.sectionCode || ''}`,
                onSelect: () => go('SectionManagementC'),
            }));

        if (courses.length) result.push({ label: 'My Courses', items: courses });
        if (students.length) result.push({ label: 'Students', items: students });
        if (sections.length) result.push({ label: 'Department Sections', items: sections });
        if (pages.length) result.push({ label: 'Pages', items: pages });

        return result;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, data, role, isCoordinator]);

    return (
        <div className="topbar-center">
            <div className="tb-search-wrap" ref={wrapRef}>
                <i className="fa-solid fa-magnifying-glass tb-search-icon"></i>
                <input
                    type="text"
                    className="tb-search-input"
                    placeholder="Search courses, students, or pages..."
                    value={query}
                    onFocus={() => {
                        setFocused(true);
                        ensureLoaded();
                    }}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                            setFocused(false);
                            e.currentTarget.blur();
                        }
                    }}
                />
                {query && (
                    <button
                        type="button"
                        className="tb-search-clear"
                        onClick={() => setQuery('')}
                        aria-label="Clear search"
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                )}

                {focused && query && groups && (
                    <div className="tb-search-dropdown">
                        {groups.length === 0 && (
                            <div className="tb-search-empty">No matches for "{query}".</div>
                        )}

                        {groups.map((group) => (
                            <React.Fragment key={group.label}>
                                <div className="tb-search-group-label">{group.label}</div>
                                {group.items.map((item) => (
                                    <a
                                        key={item.key}
                                        href="#"
                                        className="tb-search-result"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            item.onSelect();
                                        }}
                                    >
                                        <i className={`fa-solid ${item.icon} tb-search-result-icon`}></i>
                                        <span>
                                            <strong>{item.title}</strong>
                                            {item.sub && <span className="tb-search-result-sub"> {item.sub}</span>}
                                        </span>
                                    </a>
                                ))}
                            </React.Fragment>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

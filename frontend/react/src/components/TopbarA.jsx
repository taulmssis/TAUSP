import React, { useState, useRef, useEffect, useMemo } from 'react';
import { apiFetch } from '../utils/api';
import { logoutUser } from '../utils/auth';
import EntityInfoModal from './EntityInfoModal';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage } from '../i18n/LanguageContext';
import { enumLabel } from '../i18n/enumLabel';
import './Topbar.css';

const ADMIN_PAGES = [
    { page: 'HomePageA', icon: 'fa-house' },
    { page: 'UserManagementA', icon: 'fa-user-group' },
    { page: 'FacultyManagementA', icon: 'fa-building-columns' },
    { page: 'DepartmentManagementA', icon: 'fa-sitemap' },
    { page: 'CourseManagementA', icon: 'fa-book' },
    { page: 'SectionManagementA', icon: 'fa-list' },
    { page: 'InstructorManagementA', icon: 'fa-chalkboard-user' },
    { page: 'StudentManagementA', icon: 'fa-user-graduate' },
    { page: 'SemesterManagementA', icon: 'fa-calendar-days' },
    { page: 'RegistrationWindowManagementA', icon: 'fa-clipboard-list' },
    { page: 'UniversityManagementA', icon: 'fa-building' },
    { page: 'GpaPolicyManagementA', icon: 'fa-scale-balanced' },
    { page: 'AuditLogViewerA', icon: 'fa-clock-rotate-left' },
    { page: 'AnnouncementsPageA', icon: 'fa-bullhorn' },
];

export default function TopbarA({ setActivePage }) {
    const { t, fmt } = useLanguage();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const [openEntity, setOpenEntity] = useState(null);
    const topbarRef = useRef(null);

    const [students, setStudents] = useState([]);
    const [instructors, setInstructors] = useState([]);
    const [users, setUsers] = useState([]);
    const [courses, setCourses] = useState([]);
    const [sections, setSections] = useState([]);
    const [departments, setDepartments] = useState([]);

    useEffect(() => {
        let cancelled = false;

        async function loadSearchData() {
            try {
                const [studRes, instrRes, usersRes, courseRes, secRes, deptRes] = await Promise.all([
                    apiFetch('/api/students', { method: 'GET' }),
                    apiFetch('/api/instructors', { method: 'GET' }),
                    apiFetch('/api/users', { method: 'GET' }),
                    apiFetch('/api/courses', { method: 'GET' }),
                    apiFetch('/api/sections', { method: 'GET' }),
                    apiFetch('/api/departments', { method: 'GET' }),
                ]);
                if (cancelled) return;
                if (studRes.ok) setStudents(await studRes.json());
                if (instrRes.ok) setInstructors(await instrRes.json());
                if (usersRes.ok) setUsers(await usersRes.json());
                if (courseRes.ok) setCourses(await courseRes.json());
                if (secRes.ok) setSections(await secRes.json());
                if (deptRes.ok) setDepartments(await deptRes.json());
            } catch {
                // Search stays best-effort - a failed group just won't show results.
            }
        }

        loadSearchData();
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        function handleClickOutside(event) {
            if (topbarRef.current && !topbarRef.current.contains(event.target)) {
                setIsProfileOpen(false);
                setIsSearchFocused(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const searchResults = useMemo(() => {
        const q = fmt.lower(searchQuery.trim());
        if (!q) return null;

        const matchedPages = ADMIN_PAGES
            .filter((p) => fmt.includes(t(`nav.${p.page}`), q))
            .slice(0, 4);

        const matchedStudents = students
            .filter((s) => fmt.includes(`${s.firstName} ${s.lastName}`, q) || (s.studentNumber || '').includes(q))
            .slice(0, 4);

        const matchedInstructors = instructors
            .filter((i) => fmt.includes(`${i.firstName} ${i.lastName}`, q) || fmt.includes(i.departmentName || '', q))
            .slice(0, 4);

        const matchedUsers = users
            .filter((u) => fmt.includes(u.username || '', q) || fmt.includes(u.universityEmail || '', q))
            .slice(0, 4);

        const matchedCourses = courses
            .filter((c) => fmt.includes(c.courseCode || '', q) || fmt.includes(c.courseName || '', q))
            .slice(0, 4);

        const matchedSections = sections
            .filter((s) => fmt.includes(s.courseName || '', q) || fmt.includes(s.sectionCode || '', q))
            .slice(0, 4);

        const matchedDepartments = departments
            .filter((d) => fmt.includes(d.departmentName || '', q))
            .slice(0, 4);

        return {
            matchedPages,
            matchedStudents,
            matchedInstructors,
            matchedUsers,
            matchedCourses,
            matchedSections,
            matchedDepartments,
        };
    }, [searchQuery, students, instructors, users, courses, sections, departments, t, fmt]);

    const hasResults = searchResults && Object.values(searchResults).some((group) => group.length > 0);

    const closeSearch = () => {
        setIsSearchFocused(false);
        setSearchQuery('');
    };

    const goToPage = (page, params) => {
        closeSearch();
        setActivePage(page, params);
    };

    // Students/instructors/users/courses open an in-place info window instead of navigating away.
    const openEntityInfo = (type, id) => {
        closeSearch();
        setOpenEntity({ type, id });
    };

    return (
        <header className="topbar" ref={topbarRef}>
            <div className="topbar-left">
                <a
                    href="#"
                    onClick={(e) => {
                        e.preventDefault();
                        setActivePage('HomePageA');
                    }}
                >
                    <img src="/assets/tau-logo.png" alt={t('topbar.logoAlt')} className="logo" />
                </a>
            </div>

            <div className="topbar-center">
                <div className="tb-search-wrap">
                    <i className="fa-solid fa-magnifying-glass tb-search-icon"></i>
                    <input
                        type="text"
                        className="tb-search-input"
                        placeholder={t('topbar.searchPlaceholder')}
                        value={searchQuery}
                        onFocus={() => setIsSearchFocused(true)}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="tb-search-clear"
                            onClick={() => setSearchQuery('')}
                            aria-label={t('topbar.clearSearch')}
                        >
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    )}

                    {isSearchFocused && searchQuery && (
                        <div className="tb-search-dropdown">
                            {!hasResults && (
                                <div className="tb-search-empty">{t('topbar.noMatches', { q: searchQuery })}</div>
                            )}

                            {searchResults.matchedStudents.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">{t('nav.StudentManagementA')}</div>
                                    {searchResults.matchedStudents.map((s) => (
                                        <a
                                            key={s.id}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => { e.preventDefault(); openEntityInfo('student', s.id); }}
                                        >
                                            <i className="fa-solid fa-user-graduate tb-search-result-icon"></i>
                                            <span>
                                                <strong>{s.firstName} {s.lastName}</strong>
                                                <span className="tb-search-result-sub"> {s.studentNumber}</span>
                                            </span>
                                        </a>
                                    ))}
                                </>
                            )}

                            {searchResults.matchedInstructors.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">{t('nav.InstructorManagementA')}</div>
                                    {searchResults.matchedInstructors.map((i) => (
                                        <a
                                            key={i.instructorId}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => { e.preventDefault(); openEntityInfo('instructor', i.instructorId); }}
                                        >
                                            <i className="fa-solid fa-chalkboard-user tb-search-result-icon"></i>
                                            <span>
                                                <strong>{i.firstName} {i.lastName}</strong>
                                                <span className="tb-search-result-sub"> {i.departmentName}</span>
                                            </span>
                                        </a>
                                    ))}
                                </>
                            )}

                            {searchResults.matchedUsers.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">{t('nav.UserManagementA')}</div>
                                    {searchResults.matchedUsers.map((u) => (
                                        <a
                                            key={u.id}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => { e.preventDefault(); openEntityInfo('user', u.id); }}
                                        >
                                            <i className="fa-solid fa-user tb-search-result-icon"></i>
                                            <span>
                                                <strong>{u.username}</strong>
                                                <span className="tb-search-result-sub"> {enumLabel(t, 'role', u.roleName)}</span>
                                            </span>
                                        </a>
                                    ))}
                                </>
                            )}

                            {searchResults.matchedCourses.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">{t('nav.CourseManagementA')}</div>
                                    {searchResults.matchedCourses.map((c) => (
                                        <a
                                            key={c.id}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => { e.preventDefault(); openEntityInfo('course', c.id); }}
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

                            {searchResults.matchedSections.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">{t('nav.SectionManagementA')}</div>
                                    {searchResults.matchedSections.map((s) => (
                                        <a
                                            key={s.id}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => { e.preventDefault(); goToPage('SectionManagementA', { sectionId: s.id }); }}
                                        >
                                            <i className="fa-solid fa-list tb-search-result-icon"></i>
                                            <span>
                                                <strong>{s.sectionCode}</strong>
                                                <span className="tb-search-result-sub"> {s.courseName}</span>
                                            </span>
                                        </a>
                                    ))}
                                </>
                            )}

                            {searchResults.matchedDepartments.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">{t('nav.DepartmentManagementA')}</div>
                                    {searchResults.matchedDepartments.map((d) => (
                                        <a
                                            key={d.departmentId}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => { e.preventDefault(); goToPage('DepartmentManagementA', { departmentId: d.departmentId }); }}
                                        >
                                            <i className="fa-solid fa-sitemap tb-search-result-icon"></i>
                                            <span>{d.departmentName}</span>
                                        </a>
                                    ))}
                                </>
                            )}

                            {searchResults.matchedPages.length > 0 && (
                                <>
                                    <div className="tb-search-group-label">{t('topbar.pages')}</div>
                                    {searchResults.matchedPages.map((p) => (
                                        <a
                                            key={p.page}
                                            href="#"
                                            className="tb-search-result"
                                            onClick={(e) => { e.preventDefault(); goToPage(p.page); }}
                                        >
                                            <i className={`fa-solid ${p.icon} tb-search-result-icon`}></i>
                                            <span>{t(`nav.${p.page}`)}</span>
                                        </a>
                                    ))}
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="topbar-right">
                <LanguageSwitcher />
                <span className="user-name">{t('topbar.userName')}</span>
                <div className="profile-circle">{t('topbar.userInitials')}</div>

                <div className="dropdown">
                    <button
                        className="dropdown-toggle-btn"
                        type="button"
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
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
                                    setActivePage('ChangePasswordPageA');
                                }}
                            >
                                {t('topbar.profile')}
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
                                {t('topbar.logout')}
                            </a>
                        </div>
                    )}
                </div>
            </div>

            <EntityInfoModal
                entity={openEntity}
                onClose={() => setOpenEntity(null)}
                students={students}
                instructors={instructors}
                users={users}
                courses={courses}
                sections={sections}
                departments={departments}
            />
        </header>
    );
}
import React from 'react';
import { parseJwt } from '../utils/jwt';
import './SidebarMainA.css';

const NAV_ITEMS = [
    { page: 'HomePageA', label: 'Home', icon: 'fa-house' },
    { page: 'UserManagementA', label: 'Users', icon: 'fa-user-group' },
    { page: 'FacultyManagementA', label: 'Faculties', icon: 'fa-building-columns' },
    { page: 'DepartmentManagementA', label: 'Departments', icon: 'fa-sitemap' },
    { page: 'CourseManagementA', label: 'Courses', icon: 'fa-book' },
    { page: 'SectionManagementA', label: 'Sections', icon: 'fa-list' },
    { page: 'InstructorManagementA', label: 'Instructors', icon: 'fa-chalkboard-user' },
    { page: 'StudentManagementA', label: 'Students', icon: 'fa-user-graduate' },
    { page: 'SemesterManagementA', label: 'Semesters', icon: 'fa-calendar-days' },
    { page: 'RegistrationWindowManagementA', label: 'Registration', icon: 'fa-clipboard-list' },
    { page: 'UniversityManagementA', label: 'Universities', icon: 'fa-building' },
    { page: 'GpaPolicyManagementA', label: 'GPA Policies', icon: 'fa-scale-balanced' },
    { page: 'AuditLogViewerA', label: 'Audit Log', icon: 'fa-clock-rotate-left' },
    { page: 'AnnouncementsPageA', label: 'Announcements', icon: 'fa-bullhorn' },
];

function getInitials(name) {
    if (!name) return '';
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0].toUpperCase())
        .join('');
}

export default function SidebarMainA({ activePage, setActivePage }) {
    const token = localStorage.getItem('accessToken');
    const decoded = token ? parseJwt(token) : null;
    const adminName = decoded?.name || decoded?.unique_name || '—';
    const adminRole = decoded?.role || 'Admin';

    return (
        <aside className="sidebar">
            <div className="sidebar-profile">
                <div className="sidebar-avatar">{getInitials(adminName)}</div>
                <div className="sidebar-profile-text">
                    <div className="sidebar-name">{adminName}</div>
                    <div className="sidebar-role">{adminRole}</div>
                </div>
            </div>

            <div className="sidebar-section-label">Navigation</div>
            <nav className="sidebar-nav">
                {NAV_ITEMS.map((item) => (
                    <a
                        key={item.page}
                        href="#"
                        className={`sidebar-nav-item ${activePage === item.page ? 'active' : ''}`}
                        onClick={(e) => { e.preventDefault(); setActivePage(item.page); }}
                    >
                        <i className={`fa-solid ${item.icon}`} />
                        {item.label}
                    </a>
                ))}
            </nav>
        </aside>
    );
}
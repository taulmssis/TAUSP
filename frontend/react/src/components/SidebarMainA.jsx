import React from 'react';
import { parseJwt } from '../utils/jwt';
import { useLanguage } from '../i18n/LanguageContext';
import { enumLabel } from '../i18n/enumLabel';
import './SidebarMainA.css';

const NAV_ITEMS = [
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
    const { t } = useLanguage();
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
                    <div className="sidebar-role">{enumLabel(t, 'role', adminRole)}</div>
                </div>
            </div>

            <div className="sidebar-section-label">{t('nav.title')}</div>
            <nav className="sidebar-nav">
                {NAV_ITEMS.map((item) => (
                    <a
                        key={item.page}
                        href="#"
                        className={`sidebar-nav-item ${activePage === item.page ? 'active' : ''}`}
                        onClick={(e) => { e.preventDefault(); setActivePage(item.page); }}
                    >
                        <i className={`fa-solid ${item.icon}`} />
                        {t(`nav.${item.page}`)}
                    </a>
                ))}
            </nav>
        </aside>
    );
}
import React from 'react';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

export default function SidebarMainC({ activePage, setActivePage }) {
    const { currentUser: coordinator } = useAuth();

    const initials = coordinator
        ? `${coordinator.firstName?.[0] ?? ''}${coordinator.lastName?.[0] ?? ''}`.toUpperCase()
        : '--';

    return (
        <aside className="sidebar sb-page">
            <div className="widget-box sb-panel">

                {/* Mini profile card - same pattern as the student Sidebar.jsx redesign. */}
                {coordinator && (
                    <div className="sb-profile">
                        <div className="sb-profile-avatar">{initials}</div>
                        <div className="sb-profile-info">
                            <span className="sb-profile-name">{coordinator.firstName} {coordinator.lastName}</span>
                            <span className="sb-profile-sub">{coordinator.departmentName || 'Department Head'}</span>
                        </div>
                    </div>
                )}

                <span className="block-title sb-group-label">Navigation</span>

                <a
                    href="#"
                    className={`nav-item sb-nav-item ${activePage === 'HomePageC' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); setActivePage('HomePageC'); }}
                >
                    <i className="fa-solid fa-house sb-nav-icon"></i>
                    Home
                </a>

                <a
                    href="#"
                    className={`nav-item sb-nav-item ${activePage === 'MyCoursesC' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); setActivePage('MyCoursesC'); }}
                >
                    <i className="fa-solid fa-book-open sb-nav-icon"></i>
                    My Courses
                </a>

                <a
                    href="#"
                    className={`nav-item sb-nav-item ${activePage === 'SectionManagementC' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); setActivePage('SectionManagementC'); }}
                >
                    <i className="fa-solid fa-layer-group sb-nav-icon"></i>
                    Section Management
                </a>

                <a
                    href="#"
                    className={`nav-item sb-nav-item ${activePage === 'StudentManagementC' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); setActivePage('StudentManagementC'); }}
                >
                    <i className="fa-solid fa-users sb-nav-icon"></i>
                    Student Management
                </a>

                <a
                    href="#"
                    className={`nav-item sb-nav-item ${activePage === 'RegistrationApprovalC' ? 'active' : ''}`}
                    onClick={(e) => { e.preventDefault(); setActivePage('RegistrationApprovalC'); }}
                >
                    <i className="fa-solid fa-clipboard-check sb-nav-icon"></i>
                    Registration Approval
                </a>

            </div>
        </aside>
    );
}

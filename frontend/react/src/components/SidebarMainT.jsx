import React from 'react';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

// This component didn't exist before - PortalLayout.jsx previously rendered
// NOTHING for a teacher outside course-details view (its branch was just
// `isCourseDetailT && <SidebarT/>`, which is `false` everywhere else). Mirrors
// SidebarMainC.jsx exactly.
export default function SidebarMainT({ activePage, setActivePage }) {
  const { currentUser: instructor } = useAuth();

  const initials = instructor
    ? `${instructor.firstName?.[0] ?? ''}${instructor.lastName?.[0] ?? ''}`.toUpperCase()
    : '--';

  return (
    <aside className="sidebar sb-page">
      <div className="widget-box sb-panel">

        {/* Mini profile card - same pattern as SidebarMainC.jsx / the student
            Sidebar.jsx redesign. */}
        {instructor && (
          <div className="sb-profile">
            <div className="sb-profile-avatar">{initials}</div>
            <div className="sb-profile-info">
              <span className="sb-profile-name">{instructor.firstName} {instructor.lastName}</span>
              <span className="sb-profile-sub">{instructor.departmentName || 'Instructor'}</span>
            </div>
          </div>
        )}

        <span className="block-title sb-group-label">Navigation</span>

        <a
          href="#"
          className={`nav-item sb-nav-item ${activePage === 'HomePageT' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActivePage('HomePageT'); }}
        >
          <i className="fa-solid fa-house sb-nav-icon"></i>
          Home
        </a>

        <a
          href="#"
          className={`nav-item sb-nav-item ${activePage === 'MyCoursesT' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActivePage('MyCoursesT'); }}
        >
          <i className="fa-solid fa-book-open sb-nav-icon"></i>
          My Courses
        </a>

      </div>
    </aside>
  );
}

import React, { useState } from 'react';
import './Sidebar.css';

export default function SidebarC({ activeSection, setActiveSection }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleNavClick = (section) => {
    setActiveSection(section);
    setIsMobileOpen(false);
  };

  const items = [
    ['submissionsC', 'fa-list-check', 'Assignments'],
    ['assessmentsC', 'fa-table-list', 'Assessments'],
    ['gradesC', 'fa-graduation-cap', 'Grades'],
    ['studentsC', 'fa-users', 'Students'],
    ['materialsC', 'fa-book', 'Materials'],
  ];

  return (
    <>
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
          <span className="block-title sb-group-label">Course Navigation</span>

          {items.map(([key, icon, label]) => (
            <a
              key={key}
              href="#"
              className={`nav-item sb-nav-item ${activeSection === key ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(key);
              }}
            >
              <i className={`fa-solid ${icon} sb-nav-icon`}></i>
              {label}
            </a>
          ))}
        </div>
      </aside>
    </>
  );
}

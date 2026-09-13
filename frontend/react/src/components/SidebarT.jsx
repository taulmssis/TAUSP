import React, { useState } from 'react';
import './Sidebar.css';

export default function SidebarT({ activeSection, setActiveSection }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleNavClick = (section) => {
    setActiveSection(section);
    setIsMobileOpen(false);
  };

  const items = [
    ['submissions', 'fa-list-check', 'Assignments'],
    ['assessments', 'fa-table-list', 'Assessments'],
    ['grades', 'fa-graduation-cap', 'Grades'],
    ['students', 'fa-users', 'Students'],
    ['materials', 'fa-book', 'Materials'],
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

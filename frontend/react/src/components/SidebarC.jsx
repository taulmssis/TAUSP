import React, { useState } from 'react';

export default function SidebarC({ activeSection, setActiveSection }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleNavClick = (section) => {
    setActiveSection(section);
    setIsMobileOpen(false); // Close drawer after selection on mobile
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        type="button"
        className="mobile-menu-toggle"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        <i
          className={`fa-solid ${isMobileOpen ? 'fa-xmark' : 'fa-bars'}`}
          style={{ marginRight: '8px' }}
        ></i>
        Navigation Menu
      </button>

      <aside className={`sidebar ${isMobileOpen ? 'mobile-expanded' : ''}`}>
        <div className="widget-box">
          <span className="block-title">Course Navigation</span>

          <a
            href="#"
            className={`nav-item ${
              activeSection === 'submissionsC' ? 'active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('submissionsC');
            }}
          >
            Assignments
          </a>

          <a
            href="#"
            className={`nav-item ${
              activeSection === 'gradesC' ? 'active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('gradesC');
            }}
          >
            Grades
          </a>

          <a
            href="#"
            className={`nav-item ${
              activeSection === 'studentsC' ? 'active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('studentsC');
            }}
          >
            Students
          </a>

          <a
            href="#"
            className={`nav-item ${
              activeSection === 'materialsC' ? 'active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('materialsC');
            }}
          >
            Materials
          </a>
        </div>
      </aside>
    </>
  );
}

import React, { useState } from 'react';

export default function SidebarT({ activeSection, setActiveSection }) {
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
              activeSection === 'submissions' ? 'active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('submissions');
            }}
          >
            Assignments
          </a>

          <a
            href="#"
            className={`nav-item ${
              activeSection === 'grades' ? 'active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('grades');
            }}
          >
            Grades
          </a>

          <a
            href="#"
            className={`nav-item ${
              activeSection === 'students' ? 'active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('students');
            }}
          >
            Students
          </a>

          <a
            href="#"
            className={`nav-item ${
              activeSection === 'materials' ? 'active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('materials');
            }}
          >
            Materials
          </a>
        </div>
      </aside>
    </>
  );
}

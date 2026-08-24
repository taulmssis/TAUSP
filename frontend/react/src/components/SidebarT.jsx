import React from 'react';

export default function SidebarT({ activeSection, setActiveSection }) {
  return (
    <aside className="sidebar">
      <div className="widget-box">
        <span className="block-title">Course Navigation</span>

        <a
          href="#"
          className={`nav-item ${
            activeSection === 'submissions' ? 'active' : ''
          }`}
          onClick={(e) => {
            e.preventDefault();
            setActiveSection('submissions');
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
            setActiveSection('grades');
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
            setActiveSection('students');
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
            setActiveSection('materials');
          }}
        >
          Materials
        </a>
      </div>
    </aside>
  );
}

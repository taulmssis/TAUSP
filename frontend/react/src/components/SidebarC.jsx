import React from 'react';

export default function SidebarC({ activeSection, setActiveSection }) {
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
            setActiveSection('submissionsC');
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
            setActiveSection('gradesC');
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
            setActiveSection('studentsC');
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
            setActiveSection('materialsC');
          }}
        >
          Materials
        </a>
      </div>
    </aside>
  );
}
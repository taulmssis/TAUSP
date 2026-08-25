import React, { useState } from 'react';

export default function SidebarMainC({ activePage, setActivePage }) {
  const [isSubmenuOpen, setIsSubmenuOpen] = useState(false);

  return (
    <aside className="sidebar">
      <div className="widget-box">
        <span className="block-title">Navigation</span>

        <a 
          href="#" 
          className={`nav-item ${activePage === 'MyCoursesC' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActivePage('MyCoursesC'); }}
        >
          My Courses
        </a>

        <a 
          href="#" 
          className={`nav-item ${activePage === 'SectionManagementC' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActivePage('SectionManagementC'); }}
        >
          Section Management
        </a>

        <a 
          href="#" 
          className={`nav-item ${activePage === 'StudentManagementC' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActivePage('StudentManagementC'); }}
        >
          Student Management
        </a>
      </div>
    </aside>
  );
}
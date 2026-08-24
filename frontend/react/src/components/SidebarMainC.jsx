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
          className={`nav-item ${activePage === '' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActivePage('SectionManagement'); }}
        >
          Section Management
        </a>

        <a 
          href="#" 
          className={`nav-item ${activePage === '' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActivePage('StudentManagement'); }}
        >
          Student Management
        </a>
      </div>
    </aside>
  );
}
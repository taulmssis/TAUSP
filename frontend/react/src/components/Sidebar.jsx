import React, { useState } from 'react';

export default function Sidebar({ activePage, setActivePage }) {
  const [isSubmenuOpen, setIsSubmenuOpen] = useState(false);

  return (
    <aside className="sidebar">
      <div className="widget-box">
        <span className="block-title">Navigation</span>

        <a 
          href="#" 
          className={`nav-item ${activePage === 'home' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActivePage('home'); }}
        >
          Home
        </a>

       <a 
      href="#" 
      className={`nav-item ${activePage === 'dashboard' ? 'active' : ''}`}
      onClick={(e) => {
        e.preventDefault();
        setIsSubmenuOpen(!isSubmenuOpen);
        setActivePage('dashboard');
      }}
    >
      <i className={`fa-solid ${isSubmenuOpen ? 'fa-caret-down' : 'fa-caret-right'}`}></i>
      Dashboard
    </a>

    {isSubmenuOpen && (
      <div className="submenu" style={{ display: 'block' }}>
        <a 
          href="#" 
          className={`nav-item sub-item ${activePage === 'myCourses' ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            setActivePage('MyCourses');
          }}
        >
          My courses
        </a>
      </div>
  )
}

        <a 
            href="#" 
            className={`nav-item ${activePage === 'enrollment' ? 'active' : ''}`} 
            onClick={(e) => {
                e.preventDefault();
                setActivePage('enrollment');
            }}
        >
            Enrollment
        </a>

        <a 
            href="#" 
            className={`nav-item ${activePage === 'support' ? 'active' : ''}`} 
            onClick={(e) => {
                e.preventDefault();
                setActivePage('support');
            }}
        >
            Support
        </a>
      </div>
    </aside>
  );
}

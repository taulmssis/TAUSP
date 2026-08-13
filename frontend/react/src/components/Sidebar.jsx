import React, { useState } from 'react';

export default function Sidebar({ activePage, setActivePage }) {
  const [isSubmenuOpen, setIsSubmenuOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleNavClick = (page) => {
    setActivePage(page);
    setIsMobileOpen(false); // Close mobile drawer on selection
  };

  return (
    <>
      {/* Button visible only on mobile screens */}
      <button 
        type="button" 
        className="mobile-menu-toggle"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        <i className={`fa-solid ${isMobileOpen ? 'fa-xmark' : 'fa-bars'}`} style={{ marginRight: '8px' }}></i> 
        Navigation Menu
      </button>

      <aside className={`sidebar ${isMobileOpen ? 'mobile-expanded' : ''}`}>
        <div className="widget-box">
          <span className="block-title">Navigation</span>

          <a 
            href="#" 
            className={`nav-item ${activePage === 'home' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); handleNavClick('home'); }}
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
                className={`nav-item sub-item ${activePage === 'my-courses' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); handleNavClick('my-courses'); }}
              >
                My courses
              </a>
            </div>
          )}

          <a 
            href="/registration.html" 
            target="_blank" 
            rel="noreferrer"
            className="nav-item"
            onClick={() => setIsMobileOpen(false)}
          >
            Enrollment <i className="fa-solid fa-arrow-up-right-from-square" style={{ fontSize: '0.75rem', marginLeft: 'auto' }}></i>
          </a>

          <a 
            href="/support.html" 
            target="_blank" 
            rel="noreferrer"
            className="nav-item"
            onClick={() => setIsMobileOpen(false)}
          >
            Support <i className="fa-solid fa-arrow-up-right-from-square" style={{ fontSize: '0.75rem', marginLeft: 'auto' }}></i>
          </a>

        </div>
      </aside>
    </>
  );
}
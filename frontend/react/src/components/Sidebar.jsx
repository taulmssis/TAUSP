import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

export default function Sidebar({ activePage, setActivePage }) {
  // All dropdowns default to CLOSED (compressed) when the user logs in
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [isMyCoursesOpen, setIsMyCoursesOpen] = useState(false);
  const [openCourseId, setOpenCourseId] = useState(null); // Tracks which course submenu is open
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Real enrolled courses, replacing the old hardcoded "Example 1 / Example 2" list.
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function loadCourses() {
      try {
        const res = await apiFetch('/api/students/me/dashboard/courses', { method: 'GET' });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const list = Array.isArray(data) ? data : (data.courses || []);
        setCourses(
          list.map((c) => ({
            id: c.enrollmentId,
            name: c.courseName || c.title || 'Course',
          }))
        );
      } catch {
        // Sidebar course list is a convenience nav aid - a failed fetch just leaves it empty.
      }
    }
    loadCourses();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleNavClick = (page) => {
    setActivePage(page);
    setIsMobileOpen(false); // Close mobile drawer on selection
  };

  const handleCourseClick = (course) => {
    setActivePage('course-detail', { enrollmentId: course.id });
    setIsMobileOpen(false);
  };

  const handleGradesClick = (course) => {
    setActivePage('course-detail-grades', { enrollmentId: course.id });
    setIsMobileOpen(false);
  };

  const toggleCourseSubmenu = (courseId, e) => {
    e.stopPropagation();
    setOpenCourseId(openCourseId === courseId ? null : courseId);
  };

  return (
    <>
      {/* Mobile Toggle Button */}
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

          {/* HOME */}
          <a 
            href="#" 
            className={`nav-item ${activePage === 'home' ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); handleNavClick('home'); }}
          >
            Home
          </a>

          {/* DASHBOARD (Collapsible - Compressed by Default) */}
          <div>
            <a 
              href="#" 
              className={`nav-item ${activePage === 'dashboard' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                setIsDashboardOpen(!isDashboardOpen);
                setActivePage('dashboard');
              }}
            >
              <i className={`fa-solid ${isDashboardOpen ? 'fa-caret-down' : 'fa-caret-right'}`}></i>
              Dashboard
            </a>

            {/* DASHBOARD SUBMENU */}
            {isDashboardOpen && (
              <div className="submenu" style={{ display: 'block', paddingLeft: '12px' }}>
                
                {/* MY COURSES (Collapsible - Compressed by Default) */}
                <div>
                  <a 
                    href="#" 
                    className={`nav-item sub-item ${activePage === 'my-courses' ? 'active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setIsMyCoursesOpen(!isMyCoursesOpen);
                      handleNavClick('my-courses');
                    }}
                  >
                    <i className={`fa-solid ${isMyCoursesOpen ? 'fa-caret-down' : 'fa-caret-right'}`}></i>
                    My courses
                  </a>

                  {/* COURSES LIST */}
                  {isMyCoursesOpen && (
                    <div style={{ paddingLeft: '12px' }}>
                      {courses.length === 0 ? (
                        <p style={{ fontSize: '0.78rem', color: '#aaa', padding: '4px 0' }}>No enrolled courses.</p>
                      ) : (
                        courses.map((course) => {
                          const isCourseOpen = openCourseId === course.id;

                          return (
                            <div key={course.id}>
                              {/* INDIVIDUAL COURSE */}
                              <a 
                                href="#" 
                                className="nav-item sub-item"
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleCourseClick(course);
                                }}
                                style={{ display: 'flex', alignItems: 'center' }}
                              >
                                <span 
                                  onClick={(e) => toggleCourseSubmenu(course.id, e)}
                                  style={{ paddingRight: '6px', cursor: 'pointer' }}
                                >
                                  <i className={`fa-solid ${isCourseOpen ? 'fa-caret-down' : 'fa-caret-right'}`}></i>
                                </span>
                                {course.name}
                              </a>

                              {/* COURSE SUBMENU: GRADES ONLY */}
                              {isCourseOpen && (
                                <div style={{ paddingLeft: '20px' }}>
                                  <a 
                                    href="#" 
                                    className="nav-item sub-item"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleGradesClick(course);
                                    }}
                                  >
                                    <i className="fa-solid fa-square-check" style={{ marginRight: '6px', fontSize: '0.8rem' }}></i>
                                    Grades
                                  </a>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>

          {/* ENROLLMENT (Opens in external website/new tab) */}
          <a 
            href="/registration.html" 
            target="_blank" 
            rel="noreferrer"
            className="nav-item"
            onClick={() => setIsMobileOpen(false)}
          >
            Enrollment <i className="fa-solid fa-arrow-up-right-from-square" style={{ fontSize: '0.75rem', marginLeft: 'auto' }}></i>
          </a>

          {/* SUPPORT (Opens in external website/new tab) */}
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

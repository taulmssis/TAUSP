import React, { useState } from 'react';

export default function Example1({ setActivePage, setSelectedAssignment }) {
  // Toggle states for Collapsible Weekly Sections
  const [collapsedWeeks, setCollapsedWeeks] = useState({});
  const [isGeneralCollapsed, setIsGeneralCollapsed] = useState(false);

  // 14-Week Academic Calendar (Fall Semester starting Oct 6)
  const weeks = [
    { id: 1, dateRange: '6 October - 12 October' },
    { id: 2, dateRange: '13 October - 19 October' },
    { id: 3, dateRange: '20 October - 26 October' },
    { id: 4, dateRange: '27 October - 2 November' },
    { id: 5, dateRange: '3 November - 9 November' },
    { id: 6, dateRange: '10 November - 16 November' },
    { id: 7, dateRange: '17 November - 23 November' },
    { id: 8, dateRange: '24 November - 30 November' },
    { id: 9, dateRange: '1 December - 7 December' },
    { id: 10, dateRange: '8 December - 14 December' },
    { id: 11, dateRange: '15 December - 21 December' },
    { id: 12, dateRange: '22 December - 28 December' },
    { id: 13, dateRange: '29 December - 4 January' },
    { id: 14, dateRange: '5 January - 11 January' },
  ];

  const toggleWeek = (id) => {
    setCollapsedWeeks((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleAssignmentClick = (assignmentData) => {
    if (setSelectedAssignment) setSelectedAssignment(assignmentData);
    if (setActivePage) setActivePage('assignment');
  };

  return (
    <div style={{ padding: '20px 0', width: '100%' }}>
      {/* PAGE TITLE & BREADCRUMBS */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '700', color: '#111', margin: '0 0 6px 0' }}>
          EXAMPLE 1 COURSE
        </h1>
        <nav style={{ fontSize: '0.85rem', color: '#a01220' }}>
          <span style={{ cursor: 'pointer' }} onClick={() => setActivePage && setActivePage('dashboard')}>Dashboard</span> / {' '}
          <span style={{ cursor: 'pointer' }} onClick={() => setActivePage && setActivePage('my-courses')}>My courses</span> / {' '}
          <span style={{ color: '#555' }}>Example 1</span>
        </nav>
      </div>

      {/* TWO-COLUMN LAYOUT (Main Content + Right Widgets) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '20px', alignItems: 'start' }}>
        
        {/* LEFT / CENTER: WEEKLY SECTIONS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          
          {/* GENERAL SECTION */}
          <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
            <div 
              onClick={() => setIsGeneralCollapsed(!isGeneralCollapsed)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
            >
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#ba122b', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className={`fa-solid ${isGeneralCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '0.85rem' }}></i>
                General
              </h3>
              <span style={{ fontSize: '0.8rem', color: '#ba122b' }}>
                {isGeneralCollapsed ? 'Expand' : 'Collapse all'}
              </span>
            </div>

            {!isGeneralCollapsed && (
              <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', color: '#a01220' }}>
                  <i className="fa-solid fa-bullhorn" style={{ color: '#ba122b' }}></i>
                  <span>Announcements</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', color: '#a01220' }}>
                  <i className="fa-solid fa-comments" style={{ color: '#ba122b' }}></i>
                  <span>Course Discussion Forum</span>
                </div>
              </div>
            )}
          </div>

          {/* DYNAMIC WEEKS */}
          {weeks.map((week) => {
            const isCollapsed = collapsedWeeks[week.id];

            return (
              <div 
                key={week.id} 
                style={{ 
                  background: '#fff', 
                  border: '1px solid #e0e0e0', 
                  borderRadius: '8px', 
                  padding: '16px' 
                }}
              >
                <div 
                  onClick={() => toggleWeek(week.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
                >
                  <i className={`fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '0.85rem', color: '#ba122b' }}></i>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', color: '#333', fontWeight: '500' }}>
                    {week.dateRange}
                  </h4>
                </div>

                {!isCollapsed && (
                  <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #f0f0f0', paddingLeft: '24px' }}>
                    
                    {/* WEEK 1 CONTENT: LECTURE MATERIAL */}
                    {week.id === 1 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                        <i className="fa-solid fa-file-pdf" style={{ color: '#dc2626', fontSize: '1.2rem' }}></i>
                        <a 
                          href="/assets/syllabus.pdf" 
                          target="_blank" 
                          rel="noreferrer"
                          style={{ color: '#a01220', textDecoration: 'none', fontWeight: '500' }}
                        >
                          Syllabus & Lecture 1: Introduction to Course.pdf
                        </a>
                      </div>
                    )}

                    {/* WEEK 2 CONTENT: ASSIGNMENT ITEM */}
                    {week.id === 2 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                        <i className="fa-solid fa-file-pen" style={{ color: '#2563eb', fontSize: '1.2rem' }}></i>
                        <a 
                          href="#" 
                          onClick={(e) => {
                            e.preventDefault();
                            handleAssignmentClick({
                              id: 'hw1',
                              title: 'Homework 1: Problem Set',
                              dueDate: '19 October 2026, 23:59',
                              course: 'Example 1'
                            });
                          }}
                          style={{ color: '#a01220', textDecoration: 'none', fontWeight: '600' }}
                        >
                          Homework 1: Problem Set
                        </a>
                        <span style={{ fontSize: '0.78rem', background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: '4px' }}>
                          Due Oct 19
                        </span>
                      </div>
                    )}

                    {/* OTHER WEEKS DEFAULT STATE */}
                    {week.id > 2 && (
                      <p style={{ margin: 0, fontSize: '0.85rem', color: '#888', italic: 'true' }}>
                        No materials posted for this week yet.
                      </p>
                    )}

                  </div>
                )}
              </div>
            );
          })}

        </div>

        {/* RIGHT SIDEBAR WIDGETS */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* SEARCH FORUMS WIDGET */}
          <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
            <h5 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '0.95rem' }}>Search forums</h5>
            <div style={{ display: 'flex', gap: '4px' }}>
              <input 
                type="text" 
                placeholder="Search" 
                style={{ width: '100%', padding: '6px 10px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '0.85rem' }}
              />
              <button type="button" style={{ background: '#f8f9fa', border: '1px solid #ccc', padding: '6px 10px', borderRadius: '4px' }}>
                <i className="fa-solid fa-magnifying-glass" style={{ fontSize: '0.8rem', color: '#555' }}></i>
              </button>
            </div>
          </div>

          {/* LATEST ANNOUNCEMENTS */}
          <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
            <h5 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '0.95rem' }}>Latest announcements</h5>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#777' }}>(No announcements have been posted yet.)</p>
          </div>

          {/* UPCOMING EVENTS */}
          <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
            <h5 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '0.95rem' }}>Upcoming events</h5>
            <div style={{ fontSize: '0.85rem', color: '#555' }}>
              <p style={{ margin: '0 0 6px 0' }}>Homework 1 Due</p>
              <span style={{ fontSize: '0.78rem', color: '#ba122b', fontWeight: '600' }}>Monday, 19 October, 23:59</span>
            </div>
          </div>

        </aside>

      </div>
    </div>
  );
}
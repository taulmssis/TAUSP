import React, { useState, useRef } from 'react';

export default function MaterialsView() {
  const [isEditMode, setIsEditMode] = useState(false);
  const [collapsedWeeks, setCollapsedWeeks] = useState({});
  const [isGeneralCollapsed, setIsGeneralCollapsed] = useState(false);

  // Modal State
  const [activeWeekId, setActiveWeekId] = useState(null);
  const [selectedType, setSelectedType] = useState('assignment'); // 'assignment' | 'file' | 'quiz' | 'exam'
  const [modalData, setModalData] = useState({ title: '', date: '', time: '', description: '', file: null });
  const fileInputRef = useRef(null);

  // Initial 14-Week Academic Calendar
  const [weeks, setWeeks] = useState([
    {
      id: 1,
      dateRange: '6 October - 12 October',
      items: [
        { id: 'item-1', type: 'file', title: 'Syllabus & Lecture 1: Introduction to Course.pdf' }
      ]
    },
    {
      id: 2,
      dateRange: '13 October - 19 October',
      items: [
        { id: 'item-2', type: 'assignment', title: 'Homework 1: Problem Set', dueDate: '19 October 2026, 23:59' }
      ]
    },
    { id: 3, dateRange: '20 October - 26 October', items: [] },
    { id: 4, dateRange: '27 October - 2 November', items: [] },
    { id: 5, dateRange: '3 November - 9 November', items: [] },
    { id: 6, dateRange: '10 November - 16 November', items: [] },
    { id: 7, dateRange: '17 November - 23 November', items: [] },
    { id: 8, dateRange: '24 November - 30 November', items: [] },
    { id: 9, dateRange: '1 December - 7 December', items: [] },
    { id: 10, dateRange: '8 December - 14 December', items: [] },
    { id: 11, dateRange: '15 December - 21 December', items: [] },
    { id: 12, dateRange: '22 December - 28 December', items: [] },
    { id: 13, dateRange: '29 December - 4 January', items: [] },
    { id: 14, dateRange: '5 January - 11 January', items: [] },
  ]);

  const toggleWeek = (id) => {
    setCollapsedWeeks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDateChange = (weekId, newRange) => {
    setWeeks(weeks.map(w => w.id === weekId ? { ...w, dateRange: newRange } : w));
  };

  // Open Modal for Specific Week
  const openAddModal = (weekId) => {
    setActiveWeekId(weekId);
    setSelectedType('assignment');
    setModalData({ title: '', date: '', time: '', description: '', file: null });
  };

  // Handle Form Submission inside Modal
  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!modalData.title && selectedType !== 'file') return;

    let itemTitle = modalData.title;
    if (selectedType === 'file' && modalData.file) {
      itemTitle = modalData.file.name;
    }

    const newItem = {
      id: `item-${Date.now()}`,
      type: selectedType,
      title: itemTitle || 'Untitled Item',
      dueDate: (selectedType === 'assignment' || selectedType === 'quiz' || selectedType === 'exam') 
        ? `${modalData.date} ${modalData.time}`.trim() 
        : null,
      fileName: modalData.file ? modalData.file.name : null
    };

    setWeeks(weeks.map(w => w.id === activeWeekId ? { ...w, items: [...w.items, newItem] } : w));
    setActiveWeekId(null);
  };

  const handleDeleteItem = (weekId, itemId) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    setWeeks(weeks.map(w => w.id === weekId ? { ...w, items: w.items.filter(i => i.id !== itemId) } : w));
  };

  return (
    <div style={{ width: '100%' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111' }}>Course Content & Weekly Materials</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#666' }}>
            {isEditMode ? 'Editing Mode Active: Add materials, assignments, quizzes, and exams.' : 'View Mode: Click edit to modify contents.'}
          </p>
        </div>

        <button
          onClick={() => setIsEditMode(!isEditMode)}
          style={{
            padding: '6px 14px',
            fontSize: '0.85rem',
            fontWeight: '600',
            borderRadius: '4px',
            cursor: 'pointer',
            border: 'none',
            backgroundColor: isEditMode ? '#22c55e' : '#a01220',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <i className={`fa-solid ${isEditMode ? 'fa-check' : 'fa-pen-to-square'}`}></i>
          {isEditMode ? 'Done Editing' : 'Edit Mode'}
        </button>
      </div>

      {/* WEEKLY SECTIONS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        
        {/* GENERAL SECTION */}
        <div style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '6px', padding: '14px' }}>
          <div 
            onClick={() => setIsGeneralCollapsed(!isGeneralCollapsed)}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
          >
            <h4 style={{ margin: 0, fontSize: '1rem', color: '#ba122b', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className={`fa-solid ${isGeneralCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '0.8rem' }}></i>
              General
            </h4>
            <span style={{ fontSize: '0.78rem', color: '#ba122b' }}>
              {isGeneralCollapsed ? 'Expand' : 'Collapse all'}
            </span>
          </div>

          {!isGeneralCollapsed && (
            <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#a01220' }}>
                <i className="fa-solid fa-bullhorn" style={{ color: '#ba122b' }}></i>
                <span>Announcements</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#a01220' }}>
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
                border: isEditMode ? '1px dashed #a01220' : '1px solid #e0e0e0', 
                borderRadius: '6px', 
                padding: '14px' 
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div 
                  onClick={() => toggleWeek(week.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', flex: 1 }}
                >
                  <i className={`fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '0.8rem', color: '#ba122b' }}></i>
                  
                  {isEditMode ? (
                    <input
                      type="text"
                      value={week.dateRange}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleDateChange(week.id, e.target.value)}
                      style={{ fontSize: '0.95rem', padding: '2px 6px', border: '1px solid #ccc', borderRadius: '4px' }}
                    />
                  ) : (
                    <h4 style={{ margin: 0, fontSize: '0.98rem', color: '#333', fontWeight: '500' }}>
                      {week.dateRange}
                    </h4>
                  )}
                </div>

                {/* ADD BUTTON */}
                {isEditMode && (
                  <button
                    onClick={() => openAddModal(week.id)}
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.78rem',
                      background: '#a01220',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    + Add Content
                  </button>
                )}
              </div>

              {!isCollapsed && (
                <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #f0f0f0', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  
                  {week.items.length > 0 ? (
                    week.items.map((item) => (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {item.type === 'assignment' && <i className="fa-solid fa-file-pen" style={{ color: '#2563eb', fontSize: '1.1rem' }}></i>}
                          {item.type === 'file' && <i className="fa-solid fa-file-pdf" style={{ color: '#dc2626', fontSize: '1.1rem' }}></i>}
                          {item.type === 'quiz' && <i className="fa-solid fa-circle-question" style={{ color: '#d97706', fontSize: '1.1rem' }}></i>}
                          {item.type === 'exam' && <i className="fa-solid fa-graduation-cap" style={{ color: '#7c3aed', fontSize: '1.1rem' }}></i>}

                          <span style={{ color: '#333', fontWeight: '500' }}>{item.title}</span>

                          {item.dueDate && (
                            <span style={{ fontSize: '0.75rem', background: '#fef3c7', color: '#92400e', padding: '2px 6px', borderRadius: '4px' }}>
                              {item.type === 'quiz' || item.type === 'exam' ? `Scheduled: ${item.dueDate}` : `Due: ${item.dueDate}`}
                            </span>
                          )}
                        </div>

                        {isEditMode && (
                          <button 
                            onClick={() => handleDeleteItem(week.id, item.id)}
                            style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.78rem' }}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    ))
                  ) : (
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#888', fontStyle: 'italic' }}>
                      No materials posted for this week yet.
                    </p>
                  )}

                </div>
              )}
            </div>
          );
        })}

      </div>

      {/* POPUP MODAL FOR ADDING CONTENT */}
      {activeWeekId && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{ background: '#fff', width: '420px', borderRadius: '8px', padding: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '1.1rem', color: '#a01220' }}>Add Content to Week</h3>
            
            {/* TYPE SELECTOR BUTTONS */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
              {[
                { id: 'assignment', label: '1. Assignment' },
                { id: 'file', label: '2. Upload File' },
                { id: 'quiz', label: '3. Quiz' },
                { id: 'exam', label: '4. Exam' }
              ].map(type => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setSelectedType(type.id)}
                  style={{
                    padding: '8px',
                    fontSize: '0.82rem',
                    borderRadius: '4px',
                    border: '1px solid #ccc',
                    cursor: 'pointer',
                    backgroundColor: selectedType === type.id ? '#a01220' : '#f9fafb',
                    color: selectedType === type.id ? '#fff' : '#333',
                    fontWeight: selectedType === type.id ? '600' : 'normal'
                  }}
                >
                  {type.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveItem} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              
              {/* TITLE FIELD (Except raw file uploads) */}
              {selectedType !== 'file' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#555', marginBottom: '4px' }}>
                    {selectedType === 'assignment' ? 'Assignment Title' : selectedType === 'quiz' ? 'Quiz Title' : 'Exam Title'}
                  </label>
                  <input
                    type="text"
                    required
                    value={modalData.title}
                    onChange={(e) => setModalData({ ...modalData, title: e.target.value })}
                    placeholder="e.g., Homework 2 or Midterm Exam"
                    style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '0.85rem' }}
                  />
                </div>
              )}

              {/* FILE ATTACHMENT FIELD (For Assignment & File Upload) */}
              {(selectedType === 'assignment' || selectedType === 'file') && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#555', marginBottom: '4px' }}>
                    {selectedType === 'file' ? 'Select File from Device' : 'Attach Assignment File (Optional)'}
                  </label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    required={selectedType === 'file'}
                    onChange={(e) => setModalData({ ...modalData, file: e.target.files[0] })}
                    style={{ fontSize: '0.82rem' }}
                  />
                </div>
              )}

              {/* DATE & TIME FIELDS (For Assignment, Quiz, and Exam) */}
              {selectedType !== 'file' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#555', marginBottom: '4px' }}>
                      {selectedType === 'assignment' ? 'Due Date' : 'Date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={modalData.date}
                      onChange={(e) => setModalData({ ...modalData, date: e.target.value })}
                      style={{ width: '100%', padding: '6px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#555', marginBottom: '4px' }}>Time</label>
                    <input
                      type="time"
                      required
                      value={modalData.time}
                      onChange={(e) => setModalData({ ...modalData, time: e.target.value })}
                      style={{ width: '100%', padding: '6px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '0.82rem' }}
                    />
                  </div>
                </div>
              )}

              {(selectedType === 'quiz' || selectedType === 'exam') && (
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#059669' }}>
                  <i className="fa-solid fa-calendar-check" style={{ marginRight: '4px' }}></i>
                  This will mark the calendar for all registered students.
                </p>
              )}

              {/* ACTIONS */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setActiveWeekId(null)}
                  style={{ padding: '6px 12px', border: '1px solid #ccc', background: '#fff', borderRadius: '4px', cursor: 'pointer', fontSize: '0.82rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '6px 14px', border: 'none', background: '#a01220', color: '#fff', borderRadius: '4px', cursor: 'pointer', fontSize: '0.82rem' }}
                >
                  Save Item
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
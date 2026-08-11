import React, { useState } from 'react';

export default function CalendarPage() {
  // Store active year and month (0-indexed: 0 = Jan, 9 = Oct)
  const [currentDate, setCurrentDate] = useState(new Date(2026, 9, 1)); 
  const [selectedDate, setSelectedDate] = useState(null);

  const events = [
    { id: 1, dateStr: '2026-10-18', title: 'CNGB 111 - Programming Assignment 3', type: 'Assignment', time: '23:59' },
    { id: 2, dateStr: '2026-10-20', title: 'MATH 119 - Midterm Exam 2', type: 'Exam', time: '23:59' },
    { id: 3, dateStr: '2026-10-24', title: 'CNGB 111 - Midterm Exam 2', type: 'Exam', time: '14:00' },
    { id: 4, dateStr: '2026-10-28', title: 'ENG 102 - Essay Draft Submission', type: 'Assignment', time: '17:00' },
    { id: 5, dateStr: '2026-11-02', title: 'ENG 102 - Research Presentation', type: 'Presentation', time: '10:00' }
  ];

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation handlers
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDate(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDate(null);
  };

  // Calendar Math: Get starting weekday (0 = Mon ... 6 = Sun)
  const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; 
  // Total days in active month
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

  const paddingBefore = Array.from({ length: firstDayIndex }, () => null);
  const monthDays = Array.from({ length: totalDaysInMonth }, (_, i) => i + 1);

  // Fill remaining slots to complete grid rows
  const totalGridSlots = paddingBefore.length + monthDays.length;
  const paddingAfterLength = (7 - (totalGridSlots % 7)) % 7;
  const paddingAfter = Array.from({ length: paddingAfterLength }, () => null);

  const calendarGrid = [...paddingBefore, ...monthDays, ...paddingAfter];

  // Format month string (e.g. "October 2026")
  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const getEventsForDay = (day) => {
    if (!day) return [];
    // Construct ISO string YYYY-MM-DD
    const formattedMonth = String(month + 1).padStart(2, '0');
    const formattedDay = String(day).padStart(2, '0');
    const targetDateStr = `${year}-${formattedMonth}-${formattedDay}`;

    return events.filter((e) => e.dateStr === targetDateStr);
  };

  const selectedDayEvents = selectedDate ? getEventsForDay(selectedDate) : [];

  return (
    <div className="content">
      <div className="welcome">
        <h1>Academic Calendar</h1>
        <p>Monthly view of your classes, assignment deadlines, and exam dates.</p>
      </div>

      <div className="info-section" style={{ background: '#fff', borderRadius: '8px', padding: '24px' }}>
        
        {/* CALENDAR HEADER & MONTH NAVIGATOR */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <h2 style={{ fontSize: '1.3rem', color: '#333', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
              <i className="fa-solid fa-calendar-days" style={{ color: '#645067' }}></i>
              {monthName}
            </h2>

            {/* MONTH SWITCH BUTTONS */}
            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                type="button"
                onClick={handlePrevMonth}
                style={{
                  padding: '6px 12px',
                  border: '1px solid #ccc',
                  background: '#fff',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.85rem'
                }}
              >
                <i className="fa-solid fa-chevron-left"></i>
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                style={{
                  padding: '6px 12px',
                  border: '1px solid #ccc',
                  background: '#fff',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.85rem'
                }}
              >
                <i className="fa-solid fa-chevron-right"></i>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: '4px', background: '#ba122b', color: '#fff', fontWeight: 'bold' }}>
              Exam
            </span>
            <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: '4px', background: '#645067', color: '#fff', fontWeight: 'bold' }}>
              Assignment
            </span>
          </div>
        </div>

        {/* UNIFIED CALENDAR CONTAINER */}
        <div 
          style={{ 
            border: '1px solid #e0e0e0', 
            borderRadius: '8px', 
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}
        >
          {/* DAY HEADERS */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: '#f6eff7', borderBottom: '1px solid #e0e0e0' }}>
            {daysOfWeek.map((day, idx) => (
              <div 
                key={idx} 
                style={{ 
                  padding: '12px 8px', 
                  fontSize: '0.75rem', 
                  fontWeight: 'bold', 
                  color: '#645067', 
                  textAlign: 'center',
                  textTransform: 'uppercase',
                  borderRight: idx < 6 ? '1px solid #e0e0e0' : 'none'
                }}
              >
                {day}
              </div>
            ))}
          </div>

          {/* MONTH DAYS GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
            {calendarGrid.map((day, index) => {
              const dayEvents = getEventsForDay(day);
              const isSelected = selectedDate === day;
              const isLastInRow = (index + 1) % 7 === 0;

              return (
                <div
                  key={index}
                  onClick={() => day && setSelectedDate(day)}
                  style={{
                    background: day ? (isSelected ? '#f3e8f4' : '#fff') : '#fafafa',
                    height: '110px',
                    padding: '8px',
                    cursor: day ? 'pointer' : 'default',
                    borderRight: isLastInRow ? 'none' : '1px solid #eee',
                    borderBottom: '1px solid #eee',
                    boxSizing: 'border-box',
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  {day && (
                    <>
                      <span 
                        style={{ 
                          fontSize: '0.85rem', 
                          fontWeight: isSelected ? '700' : '600', 
                          color: isSelected ? '#645067' : '#444',
                          marginBottom: '4px'
                        }}
                      >
                        {day}
                      </span>

                      {/* EVENT CHIPS */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                        {dayEvents.map((evt) => (
                          <div
                            key={evt.id}
                            style={{
                              fontSize: '0.7rem',
                              lineHeight: '1.25',
                              padding: '4px 6px',
                              borderRadius: '4px',
                              color: '#fff',
                              background: evt.type === 'Exam' ? '#ba122b' : '#645067',
                              whiteSpace: 'normal',
                              wordBreak: 'break-word',
                              fontWeight: '500'
                            }}
                            title={evt.title}
                          >
                            {evt.title}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* SELECTED DAY DETAILS DRAWER */}
        {selectedDate && (
          <div style={{ marginTop: '20px', padding: '16px', background: '#f8f9fa', border: '1px solid #e0e0e0', borderRadius: '6px' }}>
            <h3 style={{ fontSize: '0.95rem', color: '#333', margin: '0 0 12px 0' }}>
              Events on {currentDate.toLocaleString('default', { month: 'long' })} {selectedDate}, {year}
            </h3>
            {selectedDayEvents.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedDayEvents.map((evt) => (
                  <div key={evt.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '10px 14px', borderRadius: '4px', borderLeft: `4px solid ${evt.type === 'Exam' ? '#ba122b' : '#645067'}`, borderTop: '1px solid #eee', borderRight: '1px solid #eee', borderBottom: '1px solid #eee' }}>
                    <div>
                      <strong style={{ fontSize: '0.88rem', color: '#333' }}>{evt.title}</strong>
                      <span style={{ display: 'block', fontSize: '0.78rem', color: '#666', marginTop: '2px' }}>
                        Due Time: {evt.time}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', padding: '3px 8px', borderRadius: '4px', background: evt.type === 'Exam' ? '#f8d7da' : '#e2e3e5', color: evt.type === 'Exam' ? '#721c24' : '#383d41' }}>
                      {evt.type}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.85rem', color: '#777', margin: 0 }}>No events scheduled for this day.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

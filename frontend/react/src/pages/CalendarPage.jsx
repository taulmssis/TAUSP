import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

const TYPE_STYLE = {
  AssignmentDeadline: { label: 'Assignment', color: '#645067' },
  Assessment: { label: 'Exam', color: '#ba122b' },
  SectionMeeting: { label: 'Class', color: '#8a8a8a' },
};

function dayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCalendar() {
      try {
        const meRes = await apiFetch('/api/students/me', { method: 'GET' });
        if (!meRes.ok) throw new Error(`Status: ${meRes.status}`);
        const me = await meRes.json();

        const calRes = await apiFetch(`/api/students/${me.studentId}/calendar`, {
          method: 'GET',
        });
        if (!calRes.ok) throw new Error(`Status: ${calRes.status}`);
        const data = await calRes.json();
        if (!cancelled) setEvents(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCalendar();
    return () => {
      cancelled = true;
    };
  }, []);

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDate(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDate(null);
  };

  const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

  const paddingBefore = Array.from({ length: firstDayIndex }, () => null);
  const monthDays = Array.from({ length: totalDaysInMonth }, (_, i) => i + 1);

  const totalGridSlots = paddingBefore.length + monthDays.length;
  const paddingAfterLength = (7 - (totalGridSlots % 7)) % 7;
  const paddingAfter = Array.from({ length: paddingAfterLength }, () => null);

  const calendarGrid = [...paddingBefore, ...monthDays, ...paddingAfter];

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const getEventsForDay = (day) => {
    if (!day) return [];
    const targetKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter((e) => dayKey(new Date(e.start)) === targetKey);
  };

  const selectedDayEvents = selectedDate ? getEventsForDay(selectedDate) : [];

  if (loading) {
    return (
      <div className="content">
        <p>Loading calendar...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="content">
        <p style={{ color: 'red' }}>Couldn't load calendar: {error}</p>
      </div>
    );
  }

  return (
    <div className="content">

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
            {Object.values(TYPE_STYLE).map((s) => (
              <span
                key={s.label}
                style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: '4px', background: s.color, color: '#fff', fontWeight: 'bold' }}
              >
                {s.label}
              </span>
            ))}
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
                        {dayEvents.map((evt, i) => (
                          <div
                            key={i}
                            style={{
                              fontSize: '0.7rem',
                              lineHeight: '1.25',
                              padding: '4px 6px',
                              borderRadius: '4px',
                              color: '#fff',
                              background: TYPE_STYLE[evt.type]?.color ?? '#999',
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
                {selectedDayEvents.map((evt, i) => {
                  const style = TYPE_STYLE[evt.type] ?? { label: evt.type, color: '#999' };
                  return (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '10px 14px', borderRadius: '4px', borderLeft: `4px solid ${style.color}`, borderTop: '1px solid #eee', borderRight: '1px solid #eee', borderBottom: '1px solid #eee' }}>
                      <div>
                        <strong style={{ fontSize: '0.88rem', color: '#333' }}>{evt.title}</strong>
                        <span style={{ display: 'block', fontSize: '0.78rem', color: '#666', marginTop: '2px' }}>
                          {formatTime(evt.start)} – {formatTime(evt.end)}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 'bold', padding: '3px 8px', borderRadius: '4px', background: '#e2e3e5', color: '#383d41' }}>
                        {style.label}
                      </span>
                    </div>
                  );
                })}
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

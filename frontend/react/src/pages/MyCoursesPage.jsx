import React, { useState } from 'react';

export default function MyCoursesPage() {
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const courses = [
    {
      id: 'CNGB111',
      code: 'CNGB 111',
      title: 'Introduction to Computer Engineering Concepts',
      instructor: 'Dr. Okan Topcu',
      grade: '88/100 (AA)',
      events: [
        { title: 'Midterm Exam 2', date: 'Oct 24, 2026', type: 'Exam' },
        { title: 'Programming Assignment 3', date: 'Oct 18, 2026', type: 'Assignment' }
      ]
    },
    {
      id: 'MATH119',
      code: 'MATH 119',
      title: 'Calculus with Analytic Geometry',
      instructor: 'Prof. Derya Altintan',
      grade: '76/100 (BA)',
      events: [
        { title: 'Midterm Exam 2', date: 'Oct 31, 2026', type: 'Exam' }
      ]
    },
    {
      id: 'ENG101',
      code: 'ENG 101',
      title: 'English for Academic Purposes I',
      instructor: 'Inst. Mutlu Caliskan',
      grade: '92/100 (AA)',
      events: [
        { title: 'Research Presentation', date: 'Nov 02, 2026', type: 'Presentation' }
      ]
    }
  ];

  const filteredCourses = selectedCourse === 'all' 
    ? courses 
    : courses.filter(c => c.id === selectedCourse);

  // Helper to display active option label
  const getSelectedLabel = () => {
    if (selectedCourse === 'all') return 'All Courses';
    const found = courses.find(c => c.id === selectedCourse);
    return found ? `${found.code} - ${found.title}` : 'All Courses';
  };

  return (
    <div className="content">
      <div className="welcome">
        <h1>My Courses</h1>
        <p>View your active course performance, current grades, and upcoming deadlines.</p>
      </div>

      {/* CUSTOM STYLED DROPDOWN */}
      <div className="course-filters" style={{ position: 'relative', width: '320px', marginBottom: '20px' }}>
        <button
          type="button"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          style={{
            width: '100%',
            padding: '10px 14px',
            background: '#fff',
            border: '1px solid #ccc',
            borderRadius: '6px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            fontSize: '0.88rem',
            color: '#333',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}
        >
          <span>{getSelectedLabel()}</span>
          <i 
            className={`fa-solid ${isDropdownOpen ? 'fa-chevron-up' : 'fa-chevron-down'}`} 
            style={{ fontSize: '0.75rem', color: '#666' }}
          ></i>
        </button>

        {isDropdownOpen && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              width: '100%',
              marginTop: '6px',
              background: '#fff',
              border: '1px solid #e0e0e0',
              borderRadius: '6px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
              zIndex: 100,
              overflow: 'hidden'
            }}
          >
            <div
              onClick={() => {
                setSelectedCourse('all');
                setIsDropdownOpen(false);
              }}
              style={{
                padding: '10px 14px',
                fontSize: '0.88rem',
                cursor: 'pointer',
                background: selectedCourse === 'all' ? '#f6eff7' : '#fff',
                color: selectedCourse === 'all' ? '#645067' : '#333',
                fontWeight: selectedCourse === 'all' ? '600' : 'normal',
                borderBottom: '1px solid #f0f0f0'
              }}
            >
              All Courses
            </div>

            {courses.map((course) => (
              <div
                key={course.id}
                onClick={() => {
                  setSelectedCourse(course.id);
                  setIsDropdownOpen(false);
                }}
                style={{
                  padding: '10px 14px',
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  background: selectedCourse === course.id ? '#f6eff7' : '#fff',
                  color: selectedCourse === course.id ? '#645067' : '#333',
                  fontWeight: selectedCourse === course.id ? '600' : 'normal',
                  borderBottom: '1px solid #f0f0f0'
                }}
              >
                {course.code} - {course.title}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Courses List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {filteredCourses.map((course) => (
          <div key={course.id} className="info-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#333' }}>{course.code}: {course.title}</h3>
                <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '4px' }}>Instructor: {course.instructor}</p>
              </div>
              <div style={{ 
                padding: '6px 12px', 
                background: '#f6eff7', 
                border: '1px solid #645067', 
                borderRadius: '6px',
                color: '#645067',
                fontWeight: 'bold',
                fontSize: '0.9rem'
              }}>
                Grade: {course.grade}
              </div>
            </div>

            <div style={{ borderTop: '1px solid #eee', paddingTop: '14px' }}>
              <h4 style={{ fontSize: '0.9rem', marginBottom: '10px', color: '#444' }}>
                <i className="fa-solid fa-calendar-days" style={{ marginRight: '8px', color: '#645067' }}></i>
                Upcoming Events & Deadlines
              </h4>

              {course.events.length > 0 ? (
                <ul style={{ listStyle: 'none', paddingLeft: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {course.events.map((event, idx) => (
                    <li 
                        key={idx} 
                        style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        background: '#f8f9fa', 
                        padding: '10px 14px', 
                        borderRadius: '6px',
                        fontSize: '0.88rem',
                        gap: '12px'
                        }}
                    >
                        <span>
                        <strong style={{ color: '#333', marginRight: '6px' }}>[{event.type}]</strong> 
                        {event.title}
                        </span>
                        <span style={{ color: '#ba122b', fontWeight: '600', whiteSpace: 'nowrap' }}>
                        {event.date}
                        </span>
                    </li>
                    ))}
                </ul>
              ) : (
                <p style={{ fontSize: '0.85rem', color: '#888' }}>No upcoming deadlines for this course.</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

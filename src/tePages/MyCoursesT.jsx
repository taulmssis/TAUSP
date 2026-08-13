import React, { useState } from 'react';

export default function MyCoursesT() {
  const [selectedCourse, setSelectedCourse] = useState(null);

  // Sample course data for teacher
  const courses = [
    {
      id: 'CNGG 111',
      code: 'CNGB 111',
      name: 'Introduction to Computer Engineering',
      term: 'Fall 2026',
      schedule: 'Mon / Wed 10:00 - 11:30',
      room: 'Lab 204',
      studentsCount: 42,
    },
    {
      id: 'CNGB100',
      code: 'CNGB100',
      name: 'Skibidi Engineering',
      term: 'Fall 2026',
      schedule: 'Tue / Thu 14:00 - 15:30',
      room: 'Auditorium B',
      studentsCount: 35,
    },
    {
      id: 'YAP301',
      code: 'YAP301',
      name: 'Academic Yapping ',
      term: 'Fall 2026',
      schedule: 'Fri 09:00 - 12:00',
      room: 'Room 108',
      studentsCount: 28,
    },
  ];

  // Detailed view when a course card is clicked
  if (selectedCourse) {
    return (
      <main className="content full-width">
        <button 
          className="back-btn" 
          onClick={() => setSelectedCourse(null)}
          style={{ marginBottom: '20px', cursor: 'pointer', padding: '8px 16px' }}
        >
          ← Back to All Courses
        </button>

        <div className="course-header" style={{ marginBottom: '24px' }}>
          <h1>{selectedCourse.code}: {selectedCourse.name}</h1>
          <p><strong>Term:</strong> {selectedCourse.term} | <strong>Schedule:</strong> {selectedCourse.schedule} | <strong>Room:</strong> {selectedCourse.room}</p>
        </div>

        <div className="course-actions-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div className="card-item" style={{ cursor: 'pointer', textAlign: 'center', padding: '20px' }} onClick={(e) => e.preventDefault()}>
            <h3>Student Roster</h3>
            <p>{selectedCourse.studentsCount} Students Enrolled</p>
          </div>

          <div className="card-item" style={{ cursor: 'pointer', textAlign: 'center', padding: '20px' }} onClick={(e) => e.preventDefault()}>
            <h3>Gradebook</h3>
            <p>Enter & Manage Grades</p>
          </div>

          <div className="card-item" style={{ cursor: 'pointer', textAlign: 'center', padding: '20px' }} onClick={(e) => e.preventDefault()}>
            <h3>Attendance</h3>
            <p>Track Daily Attendance</p>
          </div>
        </div>
      </main>
    );
  }

  // Course Grid view
  return (
    <main className="content full-width">
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <h1>My Courses</h1>
        <p>Select a course to view details, roster, and gradebook.</p>
      </div>

      <div className="course-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
        {courses.map((course) => (
          <div 
            key={course.id} 
            className="card-item" 
            onClick={() => setSelectedCourse(course)}
            style={{ cursor: 'pointer', border: '1px solid #e0e0e0', padding: '20px', borderRadius: '8px' }}
          >
            <span style={{ fontSize: '0.85rem', color: '#666', fontWeight: 'bold' }}>{course.code}</span>
            <h3 style={{ margin: '8px 0 12px 0' }}>{course.name}</h3>
            <p style={{ margin: '4px 0', fontSize: '0.9rem' }}><strong>Term:</strong> {course.term}</p>
            <p style={{ margin: '4px 0', fontSize: '0.9rem' }}><strong>Schedule:</strong> {course.schedule}</p>
            <p style={{ margin: '4px 0', fontSize: '0.9rem' }}><strong>Students:</strong> {course.studentsCount}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
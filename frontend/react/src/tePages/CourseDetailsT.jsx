import React, { useState } from 'react';

// Unified sub-components
import Sidebar from '../components/Sidebar';
import SubmissionsView from '../components/Courses/SubmissionsView';
import GradebookView from '../components/Courses/GradebookView';
import MaterialsView from '../components/Courses/MaterialsView';
import StudentsView from '../components/Courses/StudentsView';

export default function CourseDetails({ courseData, onBack, userRole = 'instructor' }) {
  // Standardized tab state without appending 'C'
  const [activeSection, setActiveSection] = useState('submissions');

  const course = courseData || {
    code: 'COURSE 101',
    name: 'Course Name Placeholder',
    department: 'Department',
    semester: 'Fall 2026',
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        width: '100%',
      }}
    >
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #e0e0e0',
          paddingBottom: '12px',
        }}
      >
        <div>
          <button
            onClick={onBack}
            className="btn-secondary"
            style={{
              padding: '6px 12px',
              fontSize: '0.8rem',
              cursor: 'pointer',
              marginBottom: '8px',
              border: 'none',
            }}
          >
            ← Back to Courses
          </button>

          <h1
            style={{
              fontSize: '1.5rem',
              color: '#333',
              margin: 0,
            }}
          >
            {course.code}: {course.name}
          </h1>

          <p
            style={{
              fontSize: '0.85rem',
              color: '#666',
              margin: '4px 0 0 0',
            }}
          >
            {course.department} | {course.semester}
          </p>
        </div>
      </div>

      {/* Main Layout */}
      <div
        style={{
          display: 'flex',
          gap: '20px',
          minHeight: '500px',
        }}
      >
        {/* Dynamic Sidebar */}
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          userRole={userRole}
        />

        {/* Main View Area */}
        <main
          style={{
            flex: 1,
            background: '#fff',
            padding: '16px',
            borderRadius: '6px',
            border: '1px solid #e0e0e0',
          }}
        >
          {activeSection === 'submissions' && (
            <SubmissionsView courseData={course} userRole={userRole} />
          )}

          {activeSection === 'grades' && (
            <GradebookView courseData={course} userRole={userRole} />
          )}

          {activeSection === 'materials' && (
            <MaterialsView courseData={course} userRole={userRole} />
          )}

          {activeSection === 'students' && (
            <StudentsView courseData={course} userRole={userRole} />
          )}
        </main>
      </div>
    </div>
  );
}

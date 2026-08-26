import React, { useState } from 'react';

import SidebarT from '../components/SidebarT';
import SubmissionsView from '../components/Courses/SubmissionsView';
import MaterialsView from '../components/Courses/MaterialsView';
import GradebookView from '../components/Courses/GradebookView';
import StudentsView from '../components/Courses/StudentsView';

export default function CourseDetailsT({ courseData, onBack }) {
  const [activeSection, setActiveSection] = useState('submissions');

  const course = courseData || {
    code: 'COURSE 101',
    name: 'Course Name Placeholder',
    department: 'Department',
    semester: 'Fall 2026',
  };

  // Safe field extractions for casing compatibility across backend endpoints
  const courseCode = course.code || course.courseCode || course.CourseCode;
  const courseName = course.name || course.courseName || course.CourseName;
  const department = course.department || course.departmentName || course.DepartmentName || 'Department';
  const semester = course.semester || course.semesterName || course.SemesterName || 'Fall 2026';
  const sectionId = course.id || course.ID || course.sectionId || course.SectionID;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        width: '100%'
      }}
    >
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #e0e0e0',
          paddingBottom: '12px'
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
              border: 'none'
            }}
          >
            ← Back to Courses
          </button>

          <h1
            style={{
              fontSize: '1.5rem',
              color: '#333',
              margin: 0
            }}
          >
            {courseCode}: {courseName}
          </h1>

          <p
            style={{
              fontSize: '0.85rem',
              color: '#666',
              margin: '4px 0 0 0'
            }}
          >
            {department} | {semester}
          </p>
        </div>
      </div>

      {/* Main Layout */}
      <div
        style={{
          display: 'flex',
          gap: '20px',
          minHeight: '500px'
        }}
      >

        {/* Sidebar */}
        <SidebarT
          activeSection={activeSection}
          setActiveSection={setActiveSection}
        />

        {/* Main View Area */}
        <main
          style={{
            flex: 1,
            background: '#fff',
            padding: '16px',
            borderRadius: '6px',
            border: '1px solid #e0e0e0'
          }}
        >
          {activeSection === 'submissions' && <SubmissionsView sectionId={sectionId} />}

          {activeSection === 'grades' && <GradebookView sectionId={sectionId} courseData={course} />}

          {activeSection === 'materials' && <MaterialsView courseData={course} sectionId={sectionId} />}

          {activeSection === 'students' && <StudentsView sectionId={sectionId} courseData={course} />}
        </main>

      </div>
    </div>
  );
}

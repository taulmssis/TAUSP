import React from 'react';

import SubmissionsViewC from '../components/CoCourses/SubmissionsViewC';
import MaterialsViewC from '../components/CoCourses/MaterialsViewC';
import GradebookViewC from '../components/CoCourses/GradebookViewC';
import StudentsViewC from '../components/CoCourses/StudentsViewC';

export default function CourseDetailsC({ courseData, onBack, activeSection }) {
  const course = courseData || {
    code: 'COURSE 101',
    name: 'Course Name Placeholder',
    department: 'Department',
    semester: 'Fall 2026',
  };

  // Safe field extractions for casing compatibility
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
          {activeSection === 'submissionsC' && <SubmissionsViewC sectionId={sectionId} />}

          {activeSection === 'gradesC' && <GradebookViewC courseData={course}/>}

          {activeSection === 'materialsC' && <MaterialsViewC courseData={course} />}

          {activeSection === 'studentsC' && <StudentsViewC courseData={course} />}
        </main>

      </div>
    </div>
  );
}

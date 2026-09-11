import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';

import SubmissionsView from '../components/Courses/SubmissionsView';
import MaterialsView from '../components/Courses/MaterialsView';
import GradebookView from '../components/Courses/GradebookView';
import StudentsView from '../components/Courses/StudentsView';

export default function CourseDetailsT({ onBack, activeSection }) {
  const { sectionId } = useParams();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        // This endpoint only returns sections the caller is staffed on as
        // Instructor, so finding the section in the list doubles as the
        // authorization check - a sectionId they don't teach isn't in it.
        const res = await apiFetch('/api/instructors/me/my-courses', { method: 'GET' });
        if (!res.ok) throw new Error(`Status: ${res.status}`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : data?.data || [];
        const match = list.find((s) => String(s.id) === String(sectionId));

        if (cancelled) return;
        if (!match) setError('This section is not one of your courses.');
        else setCourse(match);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load this course.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (sectionId) load();
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

  if (loading) {
    return (
      <main className="main-content">
        <p>Loading course...</p>
      </main>
    );
  }

  if (error || !course) {
    return (
      <main className="main-content">
        <p style={{ color: 'red' }}>{error || 'Course not found.'}</p>
        <button className="btn-secondary" onClick={onBack} style={{ padding: '6px 12px', fontSize: '0.8rem', cursor: 'pointer', border: 'none' }}>
          ← Back to Courses
        </button>
      </main>
    );
  }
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
            {course.courseCode}: {course.courseName}
          </h1>

          <p
            style={{
              fontSize: '0.85rem',
              color: '#666',
              margin: '4px 0 0 0'
            }}
          >
            Section {course.sectionCode} | {course.semesterName} | {course.enrolledStudentCount}/{course.capacity} enrolled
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
          {activeSection === 'submissions' && <SubmissionsView sectionId={course.id} />}

          {activeSection === 'grades' && <GradebookView sectionId={course.id} courseData={course} />}

          {activeSection === 'materials' && <MaterialsView courseData={course} sectionId={course.id} />}

          {activeSection === 'students' && <StudentsView sectionId={course.id} courseData={course} />}
        </main>

      </div>
    </div>
  );
}

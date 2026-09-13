import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import '../pages/DashboardPage.css';

import AssignmentsView from '../components/CourseGrading/AssignmentsView';
import AssessmentsView from '../components/CourseGrading/AssessmentsView';
import FinalGradesView from '../components/CourseGrading/FinalGradesView';
import MaterialsView from '../components/Courses/MaterialsView';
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
      <main className="main-content dash-page">
        <p className="dash-muted-text">Loading course...</p>
      </main>
    );
  }

  if (error || !course) {
    return (
      <main className="main-content dash-page">
        <div className="dash-widget-box dash-section">
          <p className="dash-error-text" style={{ marginTop: 0 }}>{error || 'Course not found.'}</p>
          <button
            type="button"
            className="dash-widget-link"
            onClick={onBack}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginTop: '4px' }}
          >
            <i className="fa-solid fa-arrow-left"></i> Back to Courses
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="main-content dash-page">
      <header className="dash-header">
        <button
          type="button"
          className="dash-widget-link"
          onClick={onBack}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: '10px' }}
        >
          <i className="fa-solid fa-arrow-left"></i> Back to Courses
        </button>

        <h2 className="dash-title">
          <i className="fa-solid fa-book-open dash-title-icon"></i>
          {course.courseCode}: {course.courseName}
        </h2>
        <p className="dash-subtitle">
          Section {course.sectionCode} · {course.semesterName} · {course.enrolledStudentCount}/{course.capacity} enrolled
        </p>
      </header>

      <section className="dash-widget-box dash-section">
        {activeSection === 'submissions' && <AssignmentsView sectionId={course.id} />}

        {activeSection === 'assessments' && <AssessmentsView sectionId={course.id} />}

        {activeSection === 'grades' && <FinalGradesView sectionId={course.id} role="instructor" />}

        {activeSection === 'materials' && <MaterialsView courseData={course} sectionId={course.id} />}

        {activeSection === 'students' && <StudentsView sectionId={course.id} courseData={course} />}
      </section>
    </main>
  );
}

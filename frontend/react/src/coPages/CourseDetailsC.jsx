import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import '../pages/DashboardPage.css';

import AssignmentsView from '../components/CourseGrading/AssignmentsView';
import AssessmentsView from '../components/CourseGrading/AssessmentsView';
import FinalGradesView from '../components/CourseGrading/FinalGradesView';
import MaterialsViewC from '../components/CoCourses/MaterialsViewC';
import StudentsViewC from '../components/CoCourses/StudentsViewC';

export default function CourseDetailsC({ onBack, activeSection }) {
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
        // Same source MyCoursesC uses to build its course cards, so finding
        // the section in this list doubles as the authorization check - a
        // sectionId that isn't one of the coordinator's sections isn't in it.
        const res = await apiFetch('/api/instructors/me/my-courses', { method: 'GET' });
        if (!res.ok) throw new Error(`Status: ${res.status}`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : data?.data || [];
        const match = list.find(
          (s) => String(s.id || s.ID || s.sectionId || s.SectionID) === String(sectionId)
        );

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

  // Safe field extractions for casing compatibility
  const courseCode = course.code || course.courseCode || course.CourseCode;
  const courseName = course.name || course.courseName || course.CourseName;
  const department = course.department || course.departmentName || course.DepartmentName || 'Department';
  const semester = course.semester || course.semesterName || course.SemesterName || 'Fall 2026';
  const sectionIdForViews = course.id || course.ID || course.sectionId || course.SectionID;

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
          {courseCode}: {courseName}
        </h2>
        <p className="dash-subtitle">{department} · {semester}</p>
      </header>

      <section className="dash-widget-box dash-section">
        {activeSection === 'submissionsC' && <AssignmentsView sectionId={sectionIdForViews} />}

        {activeSection === 'assessmentsC' && <AssessmentsView sectionId={sectionIdForViews} />}

        {activeSection === 'gradesC' && <FinalGradesView sectionId={sectionIdForViews} role="coordinator" />}

        {activeSection === 'materialsC' && <MaterialsViewC courseData={course} />}

        {activeSection === 'studentsC' && <StudentsViewC courseData={course} />}
      </section>
    </main>
  );
}

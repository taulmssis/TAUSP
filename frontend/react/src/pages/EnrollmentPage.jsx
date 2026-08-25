import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

export default function EnrollmentPage() {
  const [me, setMe] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [courseCodeInput, setCourseCodeInput] = useState('');
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function loadStudentAndEnrollments() {
    const meRes = await apiFetch('/api/students/me', { method: 'GET' });
    if (!meRes.ok) throw new Error(`Status: ${meRes.status}`);
    const meData = await meRes.json();
    setMe(meData);

    const enrollRes = await apiFetch(`/api/enrollments/by-student/${meData.studentId}`, {
      method: 'GET',
    });
    if (!enrollRes.ok) throw new Error(`Status: ${enrollRes.status}`);
    const enrollData = await enrollRes.json();
    setEnrollments(enrollData.filter((e) => e.status === 'Enrolled'));
  }

  useEffect(() => {
    loadStudentAndEnrollments()
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Look up the course by code, find an open section, enroll into it.
  const handleAddCourse = async (e) => {
    e.preventDefault();
    const code = courseCodeInput.trim().toUpperCase();
    if (!code) return;

    setActionError(null);
    setBusy(true);
    try {
      const coursesRes = await apiFetch('/api/courses', { method: 'GET' });
      if (!coursesRes.ok) throw new Error(`Status: ${coursesRes.status}`);
      const courses = await coursesRes.json();
      const course = courses.find((c) => c.courseCode.toUpperCase() === code);
      if (!course) {
        setActionError(`No course found with code "${code}".`);
        return;
      }

      const sectionsRes = await apiFetch(`/api/sections/by-course/${course.id}`, {
        method: 'GET',
      });
      if (!sectionsRes.ok) throw new Error(`Status: ${sectionsRes.status}`);
      const sections = await sectionsRes.json();
      const openSection = sections.find((s) => s.enrolledCount < s.capacity);
      if (!openSection) {
        setActionError(`No open sections for ${code}.`);
        return;
      }

      const enrollRes = await apiFetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionID: openSection.id }),
      });
      if (!enrollRes.ok) {
        const data = await enrollRes.json().catch(() => null);
        setActionError(data?.message || 'Could not enroll in this course.');
        return;
      }

      setCourseCodeInput('');
      await loadStudentAndEnrollments();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveCourse = async () => {
    if (!selectedEnrollmentId) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await apiFetch(`/api/enrollments/${selectedEnrollmentId}/withdraw`, {
        method: 'PUT',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setActionError(data?.message || 'Could not drop this course.');
        return;
      }
      setSelectedEnrollmentId(null);
      await loadStudentAndEnrollments();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="content enrollment-content">
        <p>Loading...</p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="content enrollment-content">
        <p style={{ color: 'red' }}>Couldn't load enrollment data: {loadError}</p>
      </main>
    );
  }

  return (
    <main className="content enrollment-content">
      <section className="widget-box enroll-student-info">
        <dl className="profile-meta">
          <div><dt>Id Number:</dt><dd>{me.studentId}</dd></div>
          <div><dt>Name:</dt><dd>{me.firstName} {me.lastName}</dd></div>
          <div><dt>Department:</dt><dd>{me.departmentName}</dd></div>
          <div><dt>CumGpa:</dt><dd>{me.currentCGPA ?? '—'}</dd></div>
        </dl>
      </section>

      <section className="widget-box">
        <h4 className="block-title">Enrolled Courses</h4>
        {enrollments.length === 0 ? (
          <p className="no-courses-msg">No courses added yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="enroll-table">
              <thead>
                <tr>
                  <th>Select</th>
                  <th>Section Code</th>
                  <th>Course Name</th>
                  <th>Attempt</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((en) => (
                  <tr key={en.enrollmentId}>
                    <td>
                      <input
                        type="radio"
                        name="selectedCourse"
                        checked={selectedEnrollmentId === en.enrollmentId}
                        onChange={() => setSelectedEnrollmentId(en.enrollmentId)}
                      />
                    </td>
                    <td>{en.sectionCode}</td>
                    <td>{en.courseName}</td>
                    <td>{en.attemptNo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="enroll-actions">
          <button
            type="button"
            className="enroll-btn btn-danger"
            onClick={handleRemoveCourse}
            disabled={!selectedEnrollmentId || busy}
          >
            Drop Course
          </button>
        </div>
      </section>

      <section className="widget-box">
        <h4 className="block-title">Add Course</h4>
        <form onSubmit={handleAddCourse} className="add-course-form">
          <div className="form-group">
            <label htmlFor="courseCode">Course Code:</label>
            <input
              id="courseCode"
              type="text"
              placeholder="e.g. CENG101"
              value={courseCodeInput}
              onChange={(e) => setCourseCodeInput(e.target.value)}
              className="enroll-input"
              disabled={busy}
            />
          </div>
          <button type="submit" className="enroll-btn btn-primary" disabled={busy}>
            {busy ? 'Working...' : 'Add Course'}
          </button>
        </form>
        {actionError && <p style={{ color: 'red' }}>{actionError}</p>}
      </section>
    </main>
  );
}

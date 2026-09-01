import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';

export default function CourseDetailPage() {
  const { enrollmentId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'grades' ? 'grades' : 'assignments';

  const [enrollment, setEnrollment] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [grades, setGrades] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const enrollmentRes = await apiFetch(`/api/students/me/dashboard/courses/${enrollmentId}`, { method: 'GET' });
        if (!enrollmentRes.ok) throw new Error(`Status: ${enrollmentRes.status}`);
        const enrollmentData = await enrollmentRes.json();
        if (cancelled) return;
        setEnrollment(enrollmentData);

        const sectionId = enrollmentData.sectionID ?? enrollmentData.sectionId;

        const [assessmentsRes, gradesRes] = await Promise.all([
          apiFetch(`/api/assessments/section/${sectionId}`, { method: 'GET' }),
          apiFetch(`/api/students/me/dashboard/courses/${enrollmentId}/grades`, { method: 'GET' }),
        ]);

        if (!assessmentsRes.ok) throw new Error(`Status: ${assessmentsRes.status}`);
        const assessmentsData = await assessmentsRes.json();
        if (!cancelled) setAssessments(Array.isArray(assessmentsData) ? assessmentsData : []);

        if (gradesRes.ok) {
          const gradesData = await gradesRes.json();
          if (!cancelled) setGrades(gradesData);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (enrollmentId) loadData();
    return () => { cancelled = true; };
  }, [enrollmentId]);

  if (loading) {
    return (
      <main className="main-content moodle-assignment-container">
        <p>Loading course...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-content moodle-assignment-container">
        <p style={{ color: 'red' }}>Couldn't load this course: {error}</p>
        <button className="btn-moodle-sec" onClick={() => navigate('/my-courses')}>
          ← Back to Courses
        </button>
      </main>
    );
  }

  const scoreByAssessmentId = new Map(
    (grades?.assessmentResults || []).map((r) => [r.assessmentId, r.score])
  );

  return (
    <main className="main-content moodle-assignment-container">
      <div className="moodle-header">
        <h2 className="moodle-title">{enrollment?.courseName}</h2>
        <p className="moodle-due-banner">
          <strong>Section:</strong> {enrollment?.sectionCode} &nbsp;|&nbsp; <strong>Status:</strong> {enrollment?.status}
        </p>
      </div>

      <div className="moodle-action-bar" style={{ marginBottom: '15px' }}>
        <button
          className={activeTab === 'assignments' ? 'btn-moodle-pri' : 'btn-moodle-sec'}
          onClick={() => setSearchParams({})}
        >
          Assignments & Assessments
        </button>
        <button
          className={activeTab === 'grades' ? 'btn-moodle-pri' : 'btn-moodle-sec'}
          onClick={() => setSearchParams({ tab: 'grades' })}
        >
          Grades
        </button>
      </div>

      {activeTab === 'assignments' && (
        <div className="moodle-section">
          <h3>Assignments & Assessments</h3>
          {assessments.length === 0 ? (
            <p className="muted-text">Nothing scheduled for this course yet.</p>
          ) : (
            <table className="moodle-status-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Scheduled</th>
                  <th>Weight</th>
                </tr>
              </thead>
              <tbody>
                {assessments.map((a) => {
                  const isAssignment = a.type === 'Assignment';
                  return (
                    <tr
                      key={a.assessmentId}
                      onClick={() => {
                        if (isAssignment) {
                          navigate(`/courses/${enrollmentId}/assignments/${a.assessmentId}`);
                        }
                      }}
                      style={isAssignment ? { cursor: 'pointer' } : undefined}
                    >
                      <td>{a.title}</td>
                      <td>{a.type}</td>
                      <td>{new Date(a.scheduledStart).toLocaleString()}</td>
                      <td>{a.weight}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'grades' && (
        <div className="moodle-section">
          <h3>Grades</h3>
          {assessments.length === 0 ? (
            <p className="muted-text">No assessments recorded for this course yet.</p>
          ) : (
            <table className="moodle-status-table">
              <thead>
                <tr>
                  <th>Assessment</th>
                  <th>Type</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {assessments.map((a) => (
                  <tr key={a.assessmentId}>
                    <td>{a.title}</td>
                    <td>{a.type}</td>
                    <td>{scoreByAssessmentId.has(a.assessmentId) ? scoreByAssessmentId.get(a.assessmentId) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p style={{ marginTop: '15px' }}>
            <strong>Final letter grade:</strong> {grades?.finalLetterGrade || 'Not yet recorded'}
          </p>
        </div>
      )}

      <br />
      <button className="btn-moodle-sec" onClick={() => navigate('/my-courses')}>
        ← Back to Courses
      </button>
    </main>
  );
}

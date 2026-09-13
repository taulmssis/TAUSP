import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';

function getEnrollmentId(e) {
  return e?.enrollmentId ?? e?.id ?? e?.EnrollmentId;
}

function getStudentName(e) {
  const first = e?.studentFirstName ?? e?.StudentFirstName ?? '';
  const last = e?.studentLastName ?? e?.StudentLastName ?? '';
  return `${first} ${last}`.trim() || `Student ${e?.studentID ?? e?.StudentID ?? ''}`;
}

function addHours(dateString, hours) {
  const date = new Date(dateString);
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

function getEditState(grade, role) {
  if (!grade) {
    return {
      canEdit: true,
      label: 'Not submitted',
      deadline: null,
    };
  }

  const recordedAt = grade.recordedAt ?? grade.RecordedAt;
  const hours = role === 'coordinator' ? 72 : 24;
  const deadline = addHours(recordedAt, hours);
  const canEdit = Date.now() <= deadline.getTime();

  if (canEdit) {
    return {
      canEdit: true,
      label: role === 'coordinator' ? 'Coordinator correction window' : 'Instructor edit window',
      deadline,
    };
  }

  return {
    canEdit: false,
    label: role === 'coordinator' ? 'Final grade locked' : 'Instructor edit window closed',
    deadline,
  };
}

export default function FinalGradesView({ sectionId, role = 'instructor' }) {
  const [enrollments, setEnrollments] = useState([]);
  const [validGrades, setValidGrades] = useState([]);
  const [grades, setGrades] = useState({});
  const [references, setReferences] = useState({});
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!sectionId) return;

    setLoading(true);
    setError('');

    try {
      const [enrollmentRes, gradeOptionRes] = await Promise.all([
        apiFetch(`/api/sections/${sectionId}/enrollments`),
        apiFetch(`/api/sections/${sectionId}/grade-options`),
      ]);

      const enrollmentData = await enrollmentRes.json().catch(() => null);
      if (!enrollmentRes.ok) {
        throw new Error(enrollmentData?.message || `Could not load students (${enrollmentRes.status}).`);
      }

      const gradeOptionData = await gradeOptionRes.json().catch(() => null);
      if (!gradeOptionRes.ok) {
        throw new Error(gradeOptionData?.message || `Could not load grade options (${gradeOptionRes.status}).`);
      }

      const enrollmentList = Array.isArray(enrollmentData)
        ? enrollmentData
        : (enrollmentData?.data || []);

      setEnrollments(enrollmentList);
      setValidGrades(Array.isArray(gradeOptionData) ? gradeOptionData : []);

      const rowData = await Promise.all(
        enrollmentList.map(async (enrollment) => {
          const enrollmentId = getEnrollmentId(enrollment);

          const [gradeRes, referenceRes] = await Promise.all([
            apiFetch(`/api/enrollments/${enrollmentId}/section-grade`),
            apiFetch(`/api/enrollments/${enrollmentId}/final-reference`),
          ]);

          const grade = gradeRes.ok ? await gradeRes.json() : null;
          const reference = referenceRes.ok ? await referenceRes.json() : null;

          return { enrollmentId, grade, reference };
        })
      );

      const nextGrades = {};
      const nextReferences = {};
      const nextDrafts = {};

      rowData.forEach(({ enrollmentId, grade, reference }) => {
        nextGrades[enrollmentId] = grade;
        nextReferences[enrollmentId] = reference;
        nextDrafts[enrollmentId] = grade?.letterGrade ?? grade?.LetterGrade ?? '';
      });

      setGrades(nextGrades);
      setReferences(nextReferences);
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err.message || 'Could not load final grades.');
    } finally {
      setLoading(false);
    }
  }, [sectionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveGrade = async (enrollmentId) => {
    const letterGrade = drafts[enrollmentId];
    if (!letterGrade) return;

    setSaving((prev) => ({ ...prev, [enrollmentId]: true }));

    try {
      const res = await apiFetch(`/api/enrollments/${enrollmentId}/section-grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ letterGrade }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || `Could not save final grade (${res.status}).`);
      }

      setGrades((prev) => ({ ...prev, [enrollmentId]: data }));
      setDrafts((prev) => ({
        ...prev,
        [enrollmentId]: data?.letterGrade ?? data?.LetterGrade ?? letterGrade,
      }));
    } catch (err) {
      alert(err.message || 'Could not save final grade.');
    } finally {
      setSaving((prev) => ({ ...prev, [enrollmentId]: false }));
    }
  };

  if (loading) return <p className="dash-muted-text">Loading final grades...</p>;
  if (error) return <p className="dash-error-text">{error}</p>;

  return (
    <section>
      <div style={{ marginBottom: '18px' }}>
        <h3 style={{ margin: 0 }}>Final Grades</h3>
        <p className="dash-muted-text" style={{ margin: '5px 0 0' }}>
          Weighted score is reference only. The final letter grade is the instructor's academic decision.
        </p>
        <p className="dash-muted-text" style={{ margin: '3px 0 0' }}>
          Instructor changes are allowed for 24 hours after first submission; coordinator corrections are allowed for 72 hours.
        </p>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left' }}>
              <th style={{ padding: '10px' }}>Student</th>
              <th style={{ padding: '10px' }}>Student ID</th>
              <th style={{ padding: '10px' }}>Weighted Score</th>
              <th style={{ padding: '10px' }}>Final Grade</th>
              <th style={{ padding: '10px' }}>Edit Status</th>
              <th style={{ padding: '10px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {enrollments.map((enrollment) => {
              const enrollmentId = getEnrollmentId(enrollment);
              const grade = grades[enrollmentId];
              const reference = references[enrollmentId];
              const editState = getEditState(grade, role);
              const recordedGrade = grade?.letterGrade ?? grade?.LetterGrade ?? '';
              const draft = drafts[enrollmentId] ?? '';
              const dirty = draft !== recordedGrade;
              const weightedScore = reference?.weightedScore ?? reference?.WeightedScore;
              const gradedCount = reference?.assessmentsGraded ?? reference?.AssessmentsGraded;
              const totalCount = reference?.assessmentsTotal ?? reference?.AssessmentsTotal;

              return (
                <tr key={enrollmentId} style={{ borderTop: '1px solid var(--border-color, #eee)' }}>
                  <td style={{ padding: '10px', fontWeight: 600 }}>{getStudentName(enrollment)}</td>
                  <td style={{ padding: '10px' }}>{enrollment.studentID ?? enrollment.StudentID ?? '—'}</td>
                  <td style={{ padding: '10px' }}>
                    {weightedScore != null ? Number(weightedScore).toFixed(2) : '—'}
                    {totalCount != null && (
                      <div className="dash-muted-text" style={{ fontSize: '0.75rem' }}>
                        {gradedCount ?? 0}/{totalCount} assessments graded
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '10px' }}>
                    <select
                      value={draft}
                      disabled={!editState.canEdit}
                      onChange={(e) => setDrafts((prev) => ({
                        ...prev,
                        [enrollmentId]: e.target.value,
                      }))}
                      style={{ padding: '7px', minWidth: '90px' }}
                    >
                      <option value="">Select</option>
                      {validGrades.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '10px' }}>
                    <div>{editState.label}</div>
                    {editState.deadline && (
                      <div className="dash-muted-text" style={{ fontSize: '0.75rem' }}>
                        {editState.canEdit ? 'Until' : 'Closed'} {editState.deadline.toLocaleString()}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '10px' }}>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={!editState.canEdit || !draft || (!dirty && Boolean(grade)) || saving[enrollmentId]}
                      onClick={() => saveGrade(enrollmentId)}
                      style={{ border: 'none', padding: '7px 11px', cursor: editState.canEdit ? 'pointer' : 'default' }}
                    >
                      {saving[enrollmentId]
                        ? 'Saving...'
                        : grade
                          ? 'Update'
                          : 'Submit'}
                    </button>
                  </td>
                </tr>
              );
            })}

            {enrollments.length === 0 && (
              <tr>
                <td colSpan="6" style={{ padding: '18px', textAlign: 'center' }}>
                  No enrolled students.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

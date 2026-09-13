import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';

function getAssessmentId(a) {
  return a?.assessmentId ?? a?.id ?? a?.AssessmentId ?? a?.ID;
}

function getEnrollmentId(e) {
  return e?.enrollmentId ?? e?.id ?? e?.EnrollmentId;
}

function getStudentName(e) {
  const first = e?.studentFirstName ?? e?.StudentFirstName ?? '';
  const last = e?.studentLastName ?? e?.StudentLastName ?? '';
  return `${first} ${last}`.trim() || `Student ${e?.studentID ?? e?.StudentID ?? ''}`;
}

export default function AssessmentsView({ sectionId }) {
  const [assessments, setAssessments] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [scores, setScores] = useState({});
  const [drafts, setDrafts] = useState({});
  const [savingCell, setSavingCell] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Assignment');
  const [weight, setWeight] = useState('0.10');
  const [scheduledAt, setScheduledAt] = useState('');
  const [allowLateSubmission, setAllowLateSubmission] = useState(false);
  const [allowResubmission, setAllowResubmission] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const loadData = useCallback(async () => {
    if (!sectionId) return;

    setLoading(true);
    setError('');

    try {
      const [assessmentRes, enrollmentRes] = await Promise.all([
        apiFetch(`/api/assessments/section/${sectionId}`),
        apiFetch(`/api/sections/${sectionId}/enrollments`),
      ]);

      const assessmentData = await assessmentRes.json().catch(() => null);
      if (!assessmentRes.ok) {
        throw new Error(assessmentData?.message || `Could not load assessments (${assessmentRes.status}).`);
      }

      const enrollmentData = await enrollmentRes.json().catch(() => null);
      if (!enrollmentRes.ok) {
        throw new Error(enrollmentData?.message || `Could not load students (${enrollmentRes.status}).`);
      }

      const assessmentList = Array.isArray(assessmentData) ? assessmentData : [];
      const enrollmentList = Array.isArray(enrollmentData)
        ? enrollmentData
        : (enrollmentData?.data || []);

      setAssessments(assessmentList);
      setEnrollments(enrollmentList);

      const resultPairs = await Promise.all(
        assessmentList.map(async (assessment) => {
          const assessmentId = getAssessmentId(assessment);
          const res = await apiFetch(`/api/assessments/${assessmentId}/results`);
          if (!res.ok) return [assessmentId, []];
          return [assessmentId, await res.json()];
        })
      );

      const nextScores = {};
      const nextDrafts = {};

      resultPairs.forEach(([assessmentId, resultList]) => {
        nextScores[assessmentId] = {};
        nextDrafts[assessmentId] = {};

        (Array.isArray(resultList) ? resultList : []).forEach((r) => {
          const enrollmentId = r.enrollmentId ?? r.EnrollmentId;
          const score = r.score ?? r.Score;
          nextScores[assessmentId][enrollmentId] = score;
          nextDrafts[assessmentId][enrollmentId] = score;
        });
      });

      setScores(nextScores);
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err.message || 'Could not load assessments.');
    } finally {
      setLoading(false);
    }
  }, [sectionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setDraft = (assessmentId, enrollmentId, value) => {
    setDrafts((prev) => ({
      ...prev,
      [assessmentId]: {
        ...(prev[assessmentId] || {}),
        [enrollmentId]: value,
      },
    }));
  };

  const saveScore = async (assessmentId, enrollmentId) => {
    const raw = drafts?.[assessmentId]?.[enrollmentId] ?? '';
    const score = Number(raw);

    if (raw === '' || Number.isNaN(score) || score < 0 || score > 100) {
      alert('Score must be between 0 and 100.');
      return;
    }

    const key = `${assessmentId}:${enrollmentId}`;
    setSavingCell(key);

    try {
      const res = await apiFetch(`/api/assessments/${assessmentId}/results`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enrollmentId: Number(enrollmentId),
          score,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || `Could not save score (${res.status}).`);
      }

      setScores((prev) => ({
        ...prev,
        [assessmentId]: {
          ...(prev[assessmentId] || {}),
          [enrollmentId]: score,
        },
      }));
    } catch (err) {
      alert(err.message || 'Could not save score.');
    } finally {
      setSavingCell('');
    }
  };

  const createAssessment = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');

    try {
      if (!scheduledAt) throw new Error('Date/time is required.');

      const scheduledIso = new Date(scheduledAt).toISOString();

      const res = await apiFetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionId: Number(sectionId),
          title: title.trim(),
          type,
          weight: Number(weight),
          scheduledStart: scheduledIso,
          scheduledEnd: scheduledIso,
        }),
      });

      const created = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(created?.message || `Could not create assessment (${res.status}).`);
      }

      // Assignment is a specialization of Assessment in the current domain model.
      // This intentionally preserves the existing API flow. P1.5 (making these two
      // writes atomic) should be fixed separately in the backend, not hidden here.
      if (type === 'Assignment') {
        const assessmentId = created?.assessmentId ?? created?.id ?? created?.AssessmentId;

        const assignmentRes = await apiFetch('/api/assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assessmentId,
            description: null,
            deadline: scheduledIso,
            allowLateSubmission,
            allowResubmission,
          }),
        });

        const assignmentData = await assignmentRes.json().catch(() => null);
        if (!assignmentRes.ok) {
          throw new Error(
            assignmentData?.message ||
              `Assessment was created but Assignment setup failed (${assignmentRes.status}).`
          );
        }
      }

      setTitle('');
      setType('Assignment');
      setWeight('0.10');
      setScheduledAt('');
      setAllowLateSubmission(false);
      setAllowResubmission(true);
      setShowCreate(false);
      await loadData();
    } catch (err) {
      setCreateError(err.message || 'Could not create assessment.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <p className="dash-muted-text">Loading assessments...</p>;

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px', alignItems: 'flex-start', marginBottom: '18px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Assessments</h3>
          <p className="dash-muted-text" style={{ margin: '5px 0 0' }}>
            Create assessments and manage scores for assignments, quizzes, midterms, and finals.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => setShowCreate((v) => !v)}
          style={{ border: 'none', padding: '8px 14px', cursor: 'pointer' }}
        >
          {showCreate ? 'Cancel' : '+ Create Assessment'}
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={createAssessment}
          style={{
            padding: '16px',
            border: '1px solid var(--border-color, #e5e7eb)',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <h4 style={{ marginTop: 0 }}>Create Assessment</h4>
          {createError && <p className="dash-error-text">{createError}</p>}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <label>
              <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600 }}>Title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={2}
                style={{ padding: '7px' }}
              />
            </label>

            <label>
              <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600 }}>Type</span>
              <select value={type} onChange={(e) => setType(e.target.value)} style={{ padding: '7px' }}>
                <option value="Assignment">Assignment</option>
                <option value="Quiz">Quiz</option>
                <option value="Midterm">Midterm</option>
                <option value="Final">Final</option>
              </select>
            </label>

            <label>
              <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600 }}>Weight</span>
              <input
                type="number"
                min="0.01"
                max="1"
                step="0.01"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                required
                style={{ width: '90px', padding: '7px' }}
              />
            </label>

            <label>
              <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600 }}>
                {type === 'Assignment' ? 'Deadline' : 'Scheduled date'}
              </span>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
                style={{ padding: '7px' }}
              />
            </label>
          </div>

          {type === 'Assignment' && (
            <div style={{ display: 'flex', gap: '18px', margin: '14px 0' }}>
              <label>
                <input
                  type="checkbox"
                  checked={allowLateSubmission}
                  onChange={(e) => setAllowLateSubmission(e.target.checked)}
                />{' '}
                Allow late submission
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={allowResubmission}
                  onChange={(e) => setAllowResubmission(e.target.checked)}
                />{' '}
                Allow resubmission
              </label>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={creating}
            style={{ border: 'none', padding: '8px 14px', cursor: 'pointer', marginTop: type === 'Assignment' ? 0 : '14px' }}
          >
            {creating ? 'Creating...' : 'Create'}
          </button>
        </form>
      )}

      {error && <p className="dash-error-text">{error}</p>}

      {assessments.length === 0 ? (
        <p className="dash-muted-text">No assessments exist for this section yet.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse', minWidth: '850px' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}>
                <th style={{ padding: '10px', position: 'sticky', left: 0, background: 'var(--card-bg, #fff)', zIndex: 1 }}>
                  Student
                </th>
                {assessments.map((assessment) => {
                  const assessmentId = getAssessmentId(assessment);
                  const assessmentType = assessment.type ?? assessment.Type;
                  return (
                    <th key={assessmentId} style={{ padding: '10px', minWidth: '145px' }}>
                      <div>{assessment.title ?? assessment.Title}</div>
                      <small className="dash-muted-text">
                        {assessmentType} · {Number(assessment.weight ?? assessment.Weight) * 100}%
                      </small>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {enrollments.map((enrollment) => {
                const enrollmentId = getEnrollmentId(enrollment);

                return (
                  <tr key={enrollmentId} style={{ borderTop: '1px solid var(--border-color, #eee)' }}>
                    <td
                      style={{
                        padding: '10px',
                        fontWeight: 600,
                        position: 'sticky',
                        left: 0,
                        background: 'var(--card-bg, #fff)',
                      }}
                    >
                      {getStudentName(enrollment)}
                      <div className="dash-muted-text" style={{ fontSize: '0.75rem' }}>
                        ID: {enrollment.studentID ?? enrollment.StudentID ?? '—'}
                      </div>
                    </td>

                    {assessments.map((assessment) => {
                      const assessmentId = getAssessmentId(assessment);
                      const saved = scores?.[assessmentId]?.[enrollmentId];
                      const draft = drafts?.[assessmentId]?.[enrollmentId] ?? '';
                      const dirty = String(draft) !== String(saved ?? '');
                      const key = `${assessmentId}:${enrollmentId}`;

                      return (
                        <td key={assessmentId} style={{ padding: '10px' }}>
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={draft}
                              onChange={(e) => setDraft(assessmentId, enrollmentId, e.target.value)}
                              style={{ width: '68px', padding: '6px' }}
                            />
                            {dirty && (
                              <button
                                type="button"
                                className="btn-primary"
                                disabled={savingCell === key}
                                onClick={() => saveScore(assessmentId, enrollmentId)}
                                style={{ border: 'none', padding: '6px 8px', cursor: 'pointer' }}
                              >
                                {savingCell === key ? '...' : 'Save'}
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {enrollments.length === 0 && (
                <tr>
                  <td colSpan={assessments.length + 1} style={{ padding: '18px', textAlign: 'center' }}>
                    No enrolled students.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

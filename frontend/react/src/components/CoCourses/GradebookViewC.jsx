import React, { useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../../utils/api';

export default function GradebookViewC({ courseData }) {
  const [assessments, setAssessments] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [scoresMap, setScoresMap] = useState({}); // { [assessmentId]: { [enrollmentId]: score } }

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showGradeModal, setShowGradeModal] = useState(false);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState('');
  const [selectedAssessmentId, setSelectedAssessmentId] = useState('');
  const [gradeValue, setGradeValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Final Grade Submission State
  const [showFinalGradeModal, setShowFinalGradeModal] = useState(false);
  const [finalGradeEnrollmentId, setFinalGradeEnrollmentId] = useState('');
  const [finalGradeReference, setFinalGradeReference] = useState(null);
  const [letterGrade, setLetterGrade] = useState('');
  const [submittingFinal, setSubmittingFinal] = useState(false);
  const [finalGradeError, setFinalGradeError] = useState('');
  const [finalSuccessMsg, setFinalSuccessMsg] = useState('');

  // Final-grade column + valid-grade dropdown: what's actually recorded per
  // enrollment (null once fetched = no grade yet), and the department's own
  // valid letter grades for this section's GradeSystem - a free-text field let
  // typos and wrong-system grades through until GradeConverter rejected them
  // at submit time, and the table had no way to show who was already graded.
  const [finalGradesMap, setFinalGradesMap] = useState({}); // { [enrollmentId]: { letterGrade } | null }
  const [validGrades, setValidGrades] = useState([]);

  const sectionId = courseData?.sectionId || courseData?.id;

  // The backend's EnrollmentDto actually returns enrollmentId/studentID
  // (capital ID)/studentFirstName/studentLastName - not id/studentId/
  // studentName/fullName - so those were the real field names to match,
  // not just extra fallbacks to be safe.
  const getEnrollmentId = (enr) => enr.enrollmentId ?? enr.id;
  const getStudentId = (enr) => enr.studentID ?? enr.studentId;
  const getStudentName = (enr) => {
    const full = `${enr.studentFirstName || ''} ${enr.studentLastName || ''}`.trim();
    return full || enr.studentName || enr.fullName || '';
  };
  const getStudentLabel = (enr) => {
    const name = getStudentName(enr);
    if (name) return name;
    const sid = getStudentId(enr);
    return sid ? `Student ID: ${sid}` : `Enrollment #${getEnrollmentId(enr)}`;
  };

  const fetchData = useCallback(async () => {
    if (!sectionId) return;
    setLoading(true);
    setError('');

    try {
      // 1. Fetch assessments for current section
      const assessRes = await apiFetch(`/api/assessments/section/${sectionId}`);
      if (!assessRes.ok) throw new Error('Failed to load course assessments');
      const assessData = await assessRes.json();
      setAssessments(assessData || []);

      // 2. Fetch section enrollments / students
      let enrollList = [];
      const enrollRes = await apiFetch(`/api/sections/${sectionId}/enrollments`);
      if (enrollRes.ok) {
        const enrollData = await enrollRes.json();
        enrollList = Array.isArray(enrollData) ? enrollData : (enrollData?.data || []);
        setEnrollments(enrollList);
      }

      // 2b. Fetch this section's valid letter grades (METU/ITU/Hacettepe systems
      // each use different grade strings) so the Final Grade dropdown only ever
      // offers grades that will actually save.
      try {
        const gradeOptionsRes = await apiFetch(`/api/sections/${sectionId}/grade-options`);
        if (gradeOptionsRes.ok) {
          setValidGrades(await gradeOptionsRes.json());
        }
      } catch {
        // Non-fatal - the dropdown just stays empty if this fails.
      }

      // 2c. Fetch each enrollment's already-recorded final grade, if any, so the
      // table can show a Final Grade column and the modal can prefill a
      // student's existing grade instead of always starting blank.
      const gradeEntries = await Promise.all(
        enrollList.map(async (enr) => {
          const enrId = getEnrollmentId(enr);
          try {
            const res = await apiFetch(`/api/enrollments/${enrId}/section-grade`);
            if (res.ok) {
              return [enrId, await res.json()];
            }
          } catch {
            // Treated as "no grade recorded yet" below.
          }
          return [enrId, null];
        })
      );
      setFinalGradesMap(Object.fromEntries(gradeEntries));

      // 3. Fetch results for each assessment
      const scores = {};
      await Promise.all(
        (assessData || []).map(async (assessment) => {
          const res = await apiFetch(`/api/assessments/${assessment.id || assessment.assessmentId}/results`);
          if (res.ok) {
            const results = await res.json();
            const aId = assessment.id || assessment.assessmentId;
            scores[aId] = {};
            (results || []).forEach((r) => {
              scores[aId][r.enrollmentId] = r.score;
            });
          }
        })
      );
      setScoresMap(scores);
    } catch (err) {
      console.error('Error fetching gradebook data:', err);
      setError(err.message || 'Error loading gradebook data.');
    } finally {
      setLoading(false);
    }
  }, [sectionId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleGradeSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAssessmentId || !selectedEnrollmentId) return;

    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await apiFetch(`/api/assessments/${selectedAssessmentId}/results`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enrollmentId: Number(selectedEnrollmentId),
          score: Number(gradeValue)
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to submit grade (${res.status})`);
      }

      setShowGradeModal(false);
      setSelectedEnrollmentId('');
      setSelectedAssessmentId('');
      setGradeValue('');
      await fetchData();
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit grade');
    } finally {
      setSubmitting(false);
    }
  };

  // There is no "finalize the whole section" endpoint - final grades are recorded
  // one enrollment at a time (POST /api/enrollments/{id}/section-grade), which is
  // also what marks that enrollment Complete and feeds GPA/transcript. Selecting a
  // student loads their weighted score as a reference, not something the backend
  // converts to a letter grade automatically.
  const handleSelectFinalGradeStudent = async (enrollmentId) => {
    setFinalGradeEnrollmentId(enrollmentId);
    setFinalGradeReference(null);
    setFinalGradeError('');
    // Prefill with whatever's already on record so reopening this to fix a
    // grade doesn't mean guessing blind - blank for a student never graded.
    setLetterGrade(finalGradesMap[enrollmentId]?.letterGrade || '');
    if (!enrollmentId) return;

    try {
      const res = await apiFetch(`/api/enrollments/${enrollmentId}/final-reference`);
      if (res.ok) {
        setFinalGradeReference(await res.json());
      }
    } catch {
      // Reference score is only a hint for the instructor - not required to submit.
    }
  };

  const handleSubmitFinalGrade = async (e) => {
    e.preventDefault();
    if (!finalGradeEnrollmentId || !letterGrade.trim()) return;

    setSubmittingFinal(true);
    setFinalGradeError('');
    setFinalSuccessMsg('');

    try {
      const res = await apiFetch(`/api/enrollments/${finalGradeEnrollmentId}/section-grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ letterGrade: letterGrade.trim() }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to submit final grade (${res.status})`);
      }

      const savedGrade = await res.json().catch(() => null);
      setFinalGradesMap((prev) => ({
        ...prev,
        [finalGradeEnrollmentId]: savedGrade || { letterGrade: letterGrade.trim() },
      }));

      setFinalSuccessMsg('Final grade submitted successfully!');
      setShowFinalGradeModal(false);
      setFinalGradeEnrollmentId('');
      setFinalGradeReference(null);
      setLetterGrade('');
    } catch (err) {
      setFinalGradeError(err.message || 'Failed to submit final grade.');
    } finally {
      setSubmittingFinal(false);
    }
  };

  if (loading) return <p style={{ padding: '16px' }}>Loading gradebook...</p>;
  if (error) return <p style={{ color: 'red', padding: '16px' }}>{error}</p>;

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Gradebook Overview</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#666' }}>Student exam and assessment marks summary.</p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            className="btn-primary"
            style={{ padding: '8px 14px', fontSize: '0.8rem', cursor: 'pointer', border: 'none', background: '#007bff' }}
            onClick={() => {
              setShowGradeModal(!showGradeModal);
              setSubmitError('');
            }}
          >
            {showGradeModal ? 'Cancel' : '+ Submit / Edit Grade'}
          </button>

          <button
            className="btn-primary"
            onClick={() => {
              setShowFinalGradeModal(!showFinalGradeModal);
              setFinalGradeError('');
            }}
            style={{ padding: '8px 14px', fontSize: '0.8rem', cursor: 'pointer', border: 'none', background: '#28a745' }}
          >
            {showFinalGradeModal ? 'Cancel' : 'Set Final Grade'}
          </button>
        </div>
      </div>

      {finalSuccessMsg && (
        <div style={{ padding: '10px', background: '#d4edda', color: '#155724', borderRadius: '4px', marginBottom: '16px', fontSize: '0.85rem' }}>
          {finalSuccessMsg}
        </div>
      )}

      {showFinalGradeModal && (
        <form onSubmit={handleSubmitFinalGrade} style={{ background: '#f9f9f9', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #e0e0e0' }}>
          <h4 style={{ margin: '0 0 12px 0' }}>Set Final Grade</h4>
          <p style={{ margin: '0 0 12px 0', fontSize: '0.8rem', color: '#666' }}>
            This records the student's final letter grade for the course, marks their enrollment complete, and updates their GPA.
          </p>

          {finalGradeError && <p style={{ color: 'red', fontSize: '0.85rem', marginBottom: '10px' }}>{finalGradeError}</p>}

          <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Select Student</label>
              <select
                value={finalGradeEnrollmentId}
                onChange={(e) => handleSelectFinalGradeStudent(e.target.value)}
                style={{ padding: '6px', fontSize: '0.85rem' }}
                required
              >
                <option value="">-- Choose Student --</option>
                {enrollments.map((enr) => (
                  <option key={getEnrollmentId(enr)} value={getEnrollmentId(enr)}>
                    {getStudentLabel(enr)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Letter Grade</label>
              <select
                value={letterGrade}
                onChange={(e) => setLetterGrade(e.target.value)}
                style={{ padding: '6px', width: '110px', fontSize: '0.85rem' }}
                required
              >
                <option value="">-- Select --</option>
                {validGrades.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {finalGradeReference && (
              <p style={{ fontSize: '0.8rem', color: '#666', margin: 0 }}>
                Reference: {finalGradeReference.weightedScore.toFixed(1)} weighted score
                ({finalGradeReference.assessmentsGraded}/{finalGradeReference.assessmentsTotal} assessments graded) — for your own reference only, not converted automatically.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submittingFinal}
            className="btn-primary"
            style={{ padding: '8px 16px', fontSize: '0.85rem', border: 'none', cursor: 'pointer', background: '#28a745', color: '#fff', borderRadius: '4px' }}
          >
            {submittingFinal ? 'Submitting...' : 'Submit Final Grade'}
          </button>
        </form>
      )}

      {showGradeModal && (
        <form onSubmit={handleGradeSubmit} style={{ background: '#f9f9f9', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #e0e0e0' }}>
          <h4 style={{ margin: '0 0 12px 0' }}>Submit Grade to Student Record</h4>
          
          {submitError && <p style={{ color: 'red', fontSize: '0.85rem', marginBottom: '10px' }}>{submitError}</p>}

          <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Select Student</label>
              <select 
                value={selectedEnrollmentId} 
                onChange={(e) => setSelectedEnrollmentId(e.target.value)}
                style={{ padding: '6px', fontSize: '0.85rem' }}
                required
              >
                <option value="">-- Choose Student --</option>
                {enrollments.map((enr) => (
                  <option key={getEnrollmentId(enr)} value={getEnrollmentId(enr)}>
                    {getStudentLabel(enr)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Assessment</label>
              <select 
                value={selectedAssessmentId} 
                onChange={(e) => setSelectedAssessmentId(e.target.value)} 
                style={{ padding: '6px', fontSize: '0.85rem' }}
                required
              >
                <option value="">-- Select Assessment --</option>
                {assessments.map((a) => {
                  const aId = a.id || a.assessmentId;
                  return (
                    <option key={aId} value={aId}>
                      {a.title} ({Math.round(a.weight * 100)}%)
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Grade (0-100)</label>
              <input 
                type="number" 
                min="0"
                max="100"
                value={gradeValue}
                onChange={(e) => setGradeValue(e.target.value)}
                placeholder="0-100"
                style={{ padding: '6px', width: '100px', fontSize: '0.85rem' }}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={submitting}
            className="btn-primary" 
            style={{ padding: '8px 16px', fontSize: '0.85rem', border: 'none', cursor: 'pointer', background: '#28a745', color: '#fff', borderRadius: '4px' }}
          >
            {submitting ? 'Saving...' : 'Submit Grade'}
          </button>
        </form>
      )}

      <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
            <th style={{ padding: '10px' }}>Enrollment ID</th>
            <th style={{ padding: '10px' }}>Student Name</th>
            {assessments.map((a) => (
              <th key={a.id || a.assessmentId} style={{ padding: '10px' }}>
                {a.title} <br />
                <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: '#666' }}>
                  ({Math.round(a.weight * 100)}%)
                </span>
              </th>
            ))}
            <th style={{ padding: '10px' }}>Final Grade</th>
          </tr>
        </thead>
        <tbody>
          {enrollments.length === 0 ? (
            <tr>
              <td colSpan={3 + assessments.length} style={{ padding: '16px', textAlign: 'center', color: '#666' }}>
                No students currently enrolled in this section.
              </td>
            </tr>
          ) : (
            enrollments.map((enr) => {
              const enrId = getEnrollmentId(enr);
              const finalGrade = finalGradesMap[enrId]?.letterGrade;
              return (
                <tr key={enrId} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px' }}>{enrId}</td>
                  <td style={{ padding: '10px' }}>{getStudentName(enr) || 'N/A'}</td>
                  {assessments.map((a) => {
                    const aId = a.id || a.assessmentId;
                    const score = scoresMap[aId]?.[enrId];
                    return (
                      <td style={{ padding: '10px' }} key={aId}>
                        {score !== undefined && score !== null ? score : '-'}
                      </td>
                    );
                  })}
                  <td style={{ padding: '10px', fontWeight: finalGrade ? 600 : 'normal', color: finalGrade ? '#28a745' : '#999' }}>
                    {finalGrade || '—'}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </section>
  );
}

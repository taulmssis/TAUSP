import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../../utils/api';

// Assessment/assignment authoring (create/edit/delete) lives here alongside submission
// viewing, since this is the "Assignments" tab in the instructor's course navigation.
// Creating or editing an Assignment is a two-call backend operation: the Assessment row
// (POST/PUT /api/assessments) holds title/weight/type/schedule, and - only for type
// "Assignment" - a linked Assignment row (POST/PUT /api/assignments) holds the
// deadline/resubmission policy, since exams have no digital submission.
function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function SubmissionsViewC({ sectionId }) {
  const [assignments, setAssignments] = useState([]);
  const [assignmentId, setAssignmentId] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formType, setFormType] = useState('Assignment');
  const [formTitle, setFormTitle] = useState('');
  const [formWeight, setFormWeight] = useState('');
  const [formDeadline, setFormDeadline] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formAllowLate, setFormAllowLate] = useState(false);
  const [formAllowResubmit, setFormAllowResubmit] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadAssignments = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/assessments/section/${sectionId}`, { method: 'GET' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      const all = await res.json();
      const onlyAssignments = all.filter((a) => a.type === 'Assignment');
      setAssignments(onlyAssignments);
      return onlyAssignments;
    } catch (err) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [sectionId]);

  useEffect(() => {
    loadAssignments().then((list) => {
      if (list.length > 0) setAssignmentId((prev) => prev ?? list[0].assessmentId);
    });
  }, [loadAssignments]);

  useEffect(() => {
    if (!assignmentId) return;
    apiFetch(`/api/assignments/${assignmentId}/submissions`, { method: 'GET' })
      .then((res) => (res.ok ? res.json() : []))
      .then(setSubmissions)
      .catch((err) => setError(err.message));
  }, [assignmentId]);

  const resetForm = () => {
    setEditingId(null);
    setFormType('Assignment');
    setFormTitle('');
    setFormWeight('');
    setFormDeadline('');
    setFormDescription('');
    setFormAllowLate(false);
    setFormAllowResubmit(true);
    setFormError('');
  };

  const handleStartEdit = async () => {
    const current = assignments.find((a) => a.assessmentId === assignmentId);
    if (!current) return;

    setFormError('');
    setEditingId(current.assessmentId);
    setFormType(current.type);
    setFormTitle(current.title);
    setFormWeight(String(Math.round(current.weight * 100)));
    setFormDeadline(toLocalDateTimeInput(current.scheduledEnd));

    if (current.type === 'Assignment') {
      try {
        const res = await apiFetch(`/api/assignments/${current.assessmentId}`, { method: 'GET' });
        if (res.ok) {
          const detail = await res.json();
          setFormDescription(detail.description || '');
          setFormAllowLate(!!detail.allowLateSubmission);
          setFormAllowResubmit(!!detail.allowResubmission);
        }
      } catch {
        // Non-fatal: the assignment-specific fields just stay at their defaults.
      }
    }

    setShowForm(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formTitle || !formWeight || !formDeadline) return;

    setSaving(true);
    setFormError('');
    try {
      const deadlineIso = new Date(formDeadline).toISOString();

      if (editingId) {
        const assessRes = await apiFetch(`/api/assessments/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            weight: Number(formWeight) / 100,
            type: formType,
            scheduledEnd: deadlineIso,
          }),
        });

        if (!assessRes.ok) {
          const data = await assessRes.json().catch(() => null);
          throw new Error(data?.message || `Failed to update assessment (${assessRes.status})`);
        }

        if (formType === 'Assignment') {
          const assignRes = await apiFetch(`/api/assignments/${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              description: formDescription,
              deadline: deadlineIso,
              allowLateSubmission: formAllowLate,
              allowResubmission: formAllowResubmit,
            }),
          });

          if (!assignRes.ok) {
            const data = await assignRes.json().catch(() => null);
            throw new Error(data?.message || `The assessment was updated, but the assignment details failed to save (${assignRes.status})`);
          }
        }
      } else {
        // Every assessment type (Assignment, Quiz, Midterm, Final) is created the same way.
        const assessRes = await apiFetch('/api/assessments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sectionId: Number(sectionId),
            type: formType,
            title: formTitle,
            weight: Number(formWeight) / 100,
            scheduledStart: new Date().toISOString(),
            scheduledEnd: deadlineIso,
          }),
        });

        if (!assessRes.ok) {
          const data = await assessRes.json().catch(() => null);
          throw new Error(data?.message || `Failed to create assessment (${assessRes.status})`);
        }
        const assessment = await assessRes.json();

        if (formType === 'Assignment') {
          const assignRes = await apiFetch('/api/assignments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              assessmentId: assessment.assessmentId,
              description: formDescription,
              deadline: deadlineIso,
              allowLateSubmission: formAllowLate,
              allowResubmission: formAllowResubmit,
            }),
          });

          if (!assignRes.ok) {
            const data = await assignRes.json().catch(() => null);
            throw new Error(data?.message || `The assessment was created, but the assignment details failed to save (${assignRes.status})`);
          }
        }
      }

      resetForm();
      setShowForm(false);
      const list = await loadAssignments();
      setAssignmentId((list[0] && list[0].assessmentId) || null);
    } catch (err) {
      setFormError(err.message || 'Failed to save assessment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAssignment = async (id) => {
    if (!window.confirm('Delete this assessment? This also removes any student submissions filed against it.')) return;
    try {
      const res = await apiFetch(`/api/assessments/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || `Failed to delete assessment (${res.status})`);
      }
      const list = await loadAssignments();
      setAssignmentId(list.length > 0 ? list[0].assessmentId : null);
    } catch (err) {
      alert(err.message || 'Failed to delete assessment.');
    }
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p style={{ color: 'red' }}>Couldn't load: {error}</p>;

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Assignments & Submissions</h3>
          {assignments.length > 0 && (
            <select value={assignmentId ?? ''} onChange={(e) => setAssignmentId(Number(e.target.value))} style={{ marginTop: '8px' }}>
              {assignments.map((a) => (
                <option key={a.assessmentId} value={a.assessmentId}>{a.title}</option>
              ))}
            </select>
          )}
        </div>
        <button
          className="btn-primary"
          style={{ padding: '8px 14px', fontSize: '0.8rem', cursor: 'pointer', border: 'none' }}
          onClick={() => {
            if (showForm) {
              resetForm();
              setShowForm(false);
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
        >
          {showForm ? 'Cancel' : '+ New Assessment'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmitForm} style={{ background: '#f9f9f9', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #e0e0e0' }}>
          <h4 style={{ margin: '0 0 12px 0' }}>{editingId ? 'Edit Assessment' : 'Create New Assessment'}</h4>
          {formError && <p style={{ color: 'red', fontSize: '0.85rem' }}>{formError}</p>}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Type</label>
              <select value={formType} onChange={(e) => setFormType(e.target.value)} style={{ padding: '6px', fontSize: '0.85rem' }}>
                <option value="Assignment">Assignment</option>
                <option value="Quiz">Quiz</option>
                <option value="Midterm">Midterm</option>
                <option value="Final">Final</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Title</label>
              <input type="text" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} required style={{ padding: '6px', fontSize: '0.85rem' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Weight (%)</label>
              <input type="number" min="1" max="100" value={formWeight} onChange={(e) => setFormWeight(e.target.value)} required style={{ padding: '6px', width: '90px', fontSize: '0.85rem' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>
                {formType === 'Assignment' ? 'Deadline' : 'Scheduled Date/Time'}
              </label>
              <input type="datetime-local" value={formDeadline} onChange={(e) => setFormDeadline(e.target.value)} required style={{ padding: '6px', fontSize: '0.85rem' }} />
            </div>
          </div>
          {formType === 'Assignment' && (
            <>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Description</label>
                <textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)} rows={2} style={{ width: '100%', padding: '6px', fontSize: '0.85rem' }} />
              </div>
              <div style={{ display: 'flex', gap: '16px', marginBottom: '14px', fontSize: '0.85rem' }}>
                <label>
                  <input type="checkbox" checked={formAllowLate} onChange={(e) => setFormAllowLate(e.target.checked)} /> Allow late submission
                </label>
                <label>
                  <input type="checkbox" checked={formAllowResubmit} onChange={(e) => setFormAllowResubmit(e.target.checked)} /> Allow resubmission
                </label>
              </div>
            </>
          )}
          <button type="submit" disabled={saving} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', background: '#28a745', color: '#fff', borderRadius: '4px' }}>
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create'}
          </button>
        </form>
      )}

      {assignments.length === 0 ? (
        <p>No assignments for this section yet.</p>
      ) : (
        <>
          <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            {assignmentId && (
              <>
                <button
                  onClick={handleStartEdit}
                  style={{ padding: '4px 10px', fontSize: '0.78rem', background: '#fff', color: '#333', border: '1px solid #ccc', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Edit selected
                </button>
                <button
                  onClick={() => handleDeleteAssignment(assignmentId)}
                  style={{ padding: '4px 10px', fontSize: '0.78rem', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Delete selected
                </button>
              </>
            )}
          </div>

          <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
                <th style={{ padding: '10px' }}>File</th>
                <th style={{ padding: '10px' }}>Submitted</th>
                <th style={{ padding: '10px' }}>Late</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((sub) => (
                <tr key={sub.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px' }}>
                    <a href={sub.fileURL} target="_blank" rel="noreferrer">📄 {sub.fileTitle}</a>
                  </td>
                  <td style={{ padding: '10px' }}>{new Date(sub.submittedAt).toLocaleString()}</td>
                  <td style={{ padding: '10px' }}>{sub.isLate ? 'Yes' : 'No'}</td>
                </tr>
              ))}
              {submissions.length === 0 && (
                <tr><td colSpan="3" style={{ padding: '10px', textAlign: 'center' }}>No submissions yet.</td></tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

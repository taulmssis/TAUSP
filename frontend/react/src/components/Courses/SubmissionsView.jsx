import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';

export default function SubmissionsView({ sectionId }) {
  const [assignments, setAssignments] = useState([]);
  const [assignmentId, setAssignmentId] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // New Assessment/Assignment Form State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Assignment'); // 'Assignment', 'Exam', 'Quiz'
  const [weight, setWeight] = useState(0.1);
  const [maxScore, setMaxScore] = useState(100);
  const [dueDate, setDueDate] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const loadAssignments = async () => {
    try {
      const res = await apiFetch(`/api/assessments/section/${sectionId}`, { method: 'GET' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      const all = await res.json();
      const onlyAssignments = (all || []).filter((a) => a.type === 'Assignment');
      setAssignments(onlyAssignments);
      if (onlyAssignments.length > 0 && !assignmentId) {
        setAssignmentId(onlyAssignments[0].assessmentId || onlyAssignments[0].id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [sectionId]);

  useEffect(() => {
    if (!assignmentId) return;
    apiFetch(`/api/assignments/${assignmentId}/submissions`, { method: 'GET' })
      .then((res) => res.json())
      .then(setSubmissions)
      .catch((err) => setError(err.message));
  }, [assignmentId]);

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');

    try {
      const res = await apiFetch(`/api/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionId: Number(sectionId),
          title,
          type,
          weight: parseFloat(weight),
          maxScore: Number(maxScore),
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to create assessment (${res.status})`);
      }

      setShowCreateModal(false);
      setTitle('');
      setDueDate('');
      await loadAssignments();
    } catch (err) {
      setCreateError(err.message || 'Error creating assessment.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p style={{ color: 'red' }}>Couldn't load: {error}</p>;

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Assignment Submissions</h3>
          {assignments.length > 0 && (
            <select
              value={assignmentId ?? ''}
              onChange={(e) => setAssignmentId(Number(e.target.value))}
              style={{ marginTop: '8px', padding: '4px 8px' }}
            >
              {assignments.map((a) => (
                <option key={a.assessmentId || a.id} value={a.assessmentId || a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          className="btn-primary"
          onClick={() => setShowCreateModal(!showCreateModal)}
          style={{ padding: '8px 14px', fontSize: '0.8rem', cursor: 'pointer', border: 'none' }}
        >
          {showCreateModal ? 'Cancel' : '+ Create Assessment'}
        </button>
      </div>

      {showCreateModal && (
        <form
          onSubmit={handleCreateAssessment}
          style={{ background: '#f9f9f9', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #e0e0e0' }}
        >
          <h4 style={{ margin: '0 0 12px 0' }}>Create New Assessment / Assignment</h4>
          {createError && <p style={{ color: 'red', fontSize: '0.85rem' }}>{createError}</p>}

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600' }}>Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Homework 1"
                required
                style={{ padding: '6px', fontSize: '0.85rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600' }}>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} style={{ padding: '6px', fontSize: '0.85rem' }}>
                <option value="Assignment">Assignment</option>
                <option value="Exam">Exam</option>
                <option value="Quiz">Quiz</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600' }}>Weight (0.0 - 1.0)</label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                required
                style={{ padding: '6px', width: '90px', fontSize: '0.85rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600' }}>Max Score</label>
              <input
                type="number"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                required
                style={{ padding: '6px', width: '90px', fontSize: '0.85rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600' }}>Due Date</label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                style={{ padding: '6px', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="btn-primary"
            style={{ padding: '8px 16px', fontSize: '0.85rem', border: 'none', cursor: 'pointer', background: '#28a745', color: '#fff', borderRadius: '4px' }}
          >
            {creating ? 'Creating...' : 'Save Assessment'}
          </button>
        </form>
      )}

      {assignments.length === 0 ? (
        <p style={{ color: '#666', marginTop: '12px' }}>No assignments created for this section yet.</p>
      ) : (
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
      )}
    </section>
  );
}

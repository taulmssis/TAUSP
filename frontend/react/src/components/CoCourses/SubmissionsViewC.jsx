import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';

export default function SubmissionsViewC({ sectionId }) {
  const [assignments, setAssignments] = useState([]);
  const [assignmentId, setAssignmentId] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadAssignments() {
      try {
        const res = await apiFetch(`/api/assessments/section/${sectionId}`, { method: 'GET' });
        if (!res.ok) throw new Error(`Status: ${res.status}`);
        const all = await res.json();
        const onlyAssignments = all.filter((a) => a.type === 'Assignment');
        setAssignments(onlyAssignments);
        if (onlyAssignments.length > 0) setAssignmentId(onlyAssignments[0].assessmentId);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadAssignments();
  }, [sectionId]);

  useEffect(() => {
    if (!assignmentId) return;
    apiFetch(`/api/assignments/${assignmentId}/submissions`, { method: 'GET' })
      .then((res) => res.json())
      .then(setSubmissions)
      .catch((err) => setError(err.message));
  }, [assignmentId]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p style={{ color: 'red' }}>Couldn't load: {error}</p>;
  if (assignments.length === 0) return <p>No assignments for this section yet.</p>;

  return (
    <section>
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ margin: 0 }}>Assignment Submissions</h3>
        <select value={assignmentId ?? ''} onChange={(e) => setAssignmentId(Number(e.target.value))} style={{ marginTop: '8px' }}>
          {assignments.map((a) => (
            <option key={a.assessmentId} value={a.assessmentId}>{a.title}</option>
          ))}
        </select>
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
    </section>
  );
}

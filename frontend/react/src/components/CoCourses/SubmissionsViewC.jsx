import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';

export default function SubmissionsViewC({ sectionId }) {
  const [assignments, setAssignments] = useState([]);
  const [assignmentId, setAssignmentId] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [submissionsError, setSubmissionsError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Materials for the selected assignment
  const [materials, setMaterials] = useState([]);
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialFile, setMaterialFile] = useState(null);
  const [uploadingMaterial, setUploadingMaterial] = useState(false);
  const [materialError, setMaterialError] = useState('');

  // New Assessment/Assignment Form State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  // Backend AssessmentType enum is Quiz/Midterm/Assignment/Final - there is no
  // "Exam" value, so that used to be offered here and silently failed to save.
  const [type, setType] = useState('Assignment');
  const [weight, setWeight] = useState(0.1);
  const [dueDate, setDueDate] = useState('');
  const [allowLateSubmission, setAllowLateSubmission] = useState(false);
  const [allowResubmission, setAllowResubmission] = useState(true);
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
    setSubmissions([]);
    setSubmissionsError('');
    apiFetch(`/api/assignments/${assignmentId}/submissions`, { method: 'GET' })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.message || `Status: ${res.status}`);
        setSubmissions(Array.isArray(data) ? data : []);
      })
      .catch((err) => setSubmissionsError(err.message || 'Could not load submissions.'));
  }, [assignmentId]);

  const loadMaterials = async () => {
    if (!assignmentId) return;
    try {
      const res = await apiFetch(`/api/assignments/${assignmentId}`, { method: 'GET' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      const data = await res.json();
      setMaterials(data.materials || []);
    } catch (err) {
      setMaterialError(err.message);
    }
  };

  useEffect(() => {
    setMaterials([]);
    setMaterialError('');
    loadMaterials();
  }, [assignmentId]);

  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    if (!materialFile) return;
    setUploadingMaterial(true);
    setMaterialError('');
    try {
      const formData = new FormData();
      formData.append('File', materialFile);
      if (materialTitle.trim()) formData.append('Title', materialTitle.trim());

      const res = await apiFetch(`/api/assignments/${assignmentId}/materials`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to upload material (${res.status})`);
      }

      setMaterialTitle('');
      setMaterialFile(null);
      await loadMaterials();
    } catch (err) {
      setMaterialError(err.message || 'Error uploading material.');
    } finally {
      setUploadingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    if (!window.confirm('Delete this material?')) return;
    try {
      const res = await apiFetch(`/api/assignments/${assignmentId}/materials/${materialId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      await loadMaterials();
    } catch (err) {
      alert(`Could not delete material: ${err.message}`);
    }
  };

  // The download endpoint requires the same bearer token as every other API
  // call, so a plain <a href> can't be used - fetch it through apiFetch and
  // hand the browser a blob to save instead.
  const handleDownloadMaterial = async (fileURL, fileName) => {
    try {
      const res = await apiFetch(fileURL, { method: 'GET' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || 'material';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Failed to download file: ${err.message}`);
    }
  };

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');

    try {
      // AssessmentCreateDto expects scheduledStart/scheduledEnd, not dueDate - the
      // single "due date" field in this form maps to both, since assessment/exam
      // scheduling isn't distinct from a deadline in the current UI.
      const scheduledIso = dueDate ? new Date(dueDate).toISOString() : new Date().toISOString();

      const res = await apiFetch(`/api/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionId: Number(sectionId),
          title,
          type,
          weight: parseFloat(weight),
          scheduledStart: scheduledIso,
          scheduledEnd: scheduledIso,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to create assessment (${res.status})`);
      }

      const created = await res.json();

      // Assignment-type assessments need a matching Assignment record before a
      // student can open it or submit to it - Assessment and Assignment are
      // separate backend resources that share the same id.
      if (type === 'Assignment') {
        const assignmentRes = await apiFetch(`/api/assignments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assessmentId: created.assessmentId,
            description: null,
            deadline: scheduledIso,
            allowLateSubmission,
            allowResubmission,
          }),
        });

        if (!assignmentRes.ok) {
          const errData = await assignmentRes.json().catch(() => null);
          throw new Error(
            errData?.message ||
              `The assessment was created, but setting up its assignment details failed (${assignmentRes.status}). Please try again.`
          );
        }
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
                placeholder="e.g. Midterm Project"
                required
                style={{ padding: '6px', fontSize: '0.85rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600' }}>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} style={{ padding: '6px', fontSize: '0.85rem' }}>
                <option value="Assignment">Assignment</option>
                <option value="Quiz">Quiz</option>
                <option value="Midterm">Midterm</option>
                <option value="Final">Final</option>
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
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600' }}>
                {type === 'Assignment' ? 'Deadline' : 'Scheduled Date'}
              </label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                style={{ padding: '6px', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          {type === 'Assignment' && (
            <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={allowLateSubmission}
                  onChange={(e) => setAllowLateSubmission(e.target.checked)}
                />
                Allow late submission
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={allowResubmission}
                  onChange={(e) => setAllowResubmission(e.target.checked)}
                />
                Allow resubmission
              </label>
            </div>
          )}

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

      {assignments.length > 0 && assignmentId && (
        <div style={{ background: '#f9f9f9', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #e0e0e0' }}>
          <h4 style={{ margin: '0 0 12px 0' }}>Materials</h4>
          {materialError && <p style={{ color: 'red', fontSize: '0.85rem' }}>{materialError}</p>}

          {materials.length === 0 ? (
            <p style={{ color: '#666', fontSize: '0.85rem', margin: '0 0 12px 0' }}>No materials uploaded yet.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px 0' }}>
              {materials.map((m) => (
                <li key={m.materialId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #eee' }}>
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); handleDownloadMaterial(m.fileURL, m.title); }}
                    style={{ fontSize: '0.85rem' }}
                  >
                    📄 {m.title}
                  </a>
                  <button
                    className="db-btn"
                    style={{ background: '#d9534f', color: '#fff', padding: '4px 10px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.78rem' }}
                    onClick={() => handleDeleteMaterial(m.materialId)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleUploadMaterial} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Title (optional)"
              value={materialTitle}
              onChange={(e) => setMaterialTitle(e.target.value)}
              style={{ padding: '6px', fontSize: '0.85rem' }}
            />
            <input
              type="file"
              onChange={(e) => setMaterialFile(e.target.files[0] || null)}
              style={{ fontSize: '0.85rem' }}
            />
            <button
              type="submit"
              disabled={uploadingMaterial || !materialFile}
              className="btn-primary"
              style={{ padding: '6px 14px', fontSize: '0.82rem', border: 'none', cursor: 'pointer', background: '#28a745', color: '#fff', borderRadius: '4px' }}
            >
              {uploadingMaterial ? 'Uploading...' : 'Upload'}
            </button>
          </form>
        </div>
      )}

      {assignments.length === 0 ? (
        <p style={{ color: '#666', marginTop: '12px' }}>No assignments created for this section yet.</p>
      ) : submissionsError ? (
        <p style={{ color: 'red', marginTop: '12px' }}>Couldn't load submissions: {submissionsError}</p>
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

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';

const boxStyle = {
  background: 'var(--card-bg, #fff)',
  border: '1px solid var(--border-color, #e5e7eb)',
  borderRadius: '8px',
  padding: '16px',
};

function getAssessmentId(a) {
  return a?.assessmentId ?? a?.id ?? a?.AssessmentId ?? a?.ID;
}

function getEnrollmentId(s) {
  return s?.enrollmentId ?? s?.EnrollmentId;
}

function getStudentName(s) {
  const first = s?.studentFirstName ?? s?.StudentFirstName ?? '';
  const last = s?.studentLastName ?? s?.StudentLastName ?? '';
  const full = `${first} ${last}`.trim();
  return full || 'Unknown student';
}

export default function AssignmentsView({ sectionId }) {
  const [assignments, setAssignments] = useState([]);
  const [assignmentId, setAssignmentId] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [scores, setScores] = useState({});
  const [scoreDrafts, setScoreDrafts] = useState({});
  const [savingScores, setSavingScores] = useState({});

  const [materials, setMaterials] = useState([]);
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialFile, setMaterialFile] = useState(null);
  const [uploadingMaterial, setUploadingMaterial] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingAssignment, setLoadingAssignment] = useState(false);
  const [error, setError] = useState('');
  const [materialError, setMaterialError] = useState('');

  const loadAssignments = async () => {
    if (!sectionId) return;

    setLoading(true);
    setError('');

    try {
      const res = await apiFetch(`/api/assessments/section/${sectionId}`);
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || `Could not load assignments (${res.status}).`);
      }

      const all = Array.isArray(data) ? data : [];
      const onlyAssignments = all.filter(
        (a) => String(a.type ?? a.Type).toLowerCase() === 'assignment'
      );

      setAssignments(onlyAssignments);

      setAssignmentId((current) => {
        if (current && onlyAssignments.some((a) => String(getAssessmentId(a)) === String(current))) {
          return current;
        }
        return onlyAssignments.length ? String(getAssessmentId(onlyAssignments[0])) : '';
      });
    } catch (err) {
      setError(err.message || 'Could not load assignments.');
    } finally {
      setLoading(false);
    }
  };

  const loadSelectedAssignment = async () => {
    if (!assignmentId) {
      setSubmissions([]);
      setMaterials([]);
      setScores({});
      setScoreDrafts({});
      return;
    }

    setLoadingAssignment(true);
    setError('');
    setMaterialError('');

    try {
      const [submissionRes, resultRes, assignmentRes] = await Promise.all([
        apiFetch(`/api/assignments/${assignmentId}/submissions`),
        apiFetch(`/api/assessments/${assignmentId}/results`),
        apiFetch(`/api/assignments/${assignmentId}`),
      ]);

      const submissionData = await submissionRes.json().catch(() => null);
      if (!submissionRes.ok) {
        throw new Error(submissionData?.message || `Could not load submissions (${submissionRes.status}).`);
      }

      const resultData = await resultRes.json().catch(() => null);
      if (!resultRes.ok) {
        throw new Error(resultData?.message || `Could not load scores (${resultRes.status}).`);
      }

      const assignmentData = await assignmentRes.json().catch(() => null);
      if (!assignmentRes.ok) {
        throw new Error(assignmentData?.message || `Could not load assignment (${assignmentRes.status}).`);
      }

      const nextSubmissions = Array.isArray(submissionData) ? submissionData : [];
      const nextScores = {};

      (Array.isArray(resultData) ? resultData : []).forEach((r) => {
        const enrollmentId = r.enrollmentId ?? r.EnrollmentId;
        if (enrollmentId != null) {
          nextScores[enrollmentId] = r.score ?? r.Score;
        }
      });

      const drafts = {};
      nextSubmissions.forEach((s) => {
        const enrollmentId = getEnrollmentId(s);
        drafts[enrollmentId] = nextScores[enrollmentId] ?? '';
      });

      setSubmissions(nextSubmissions);
      setScores(nextScores);
      setScoreDrafts(drafts);
      setMaterials(assignmentData?.materials ?? assignmentData?.Materials ?? []);
    } catch (err) {
      setError(err.message || 'Could not load assignment data.');
    } finally {
      setLoadingAssignment(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [sectionId]);

  useEffect(() => {
    loadSelectedAssignment();
  }, [assignmentId]);

  const saveScore = async (enrollmentId) => {
    const raw = scoreDrafts[enrollmentId];
    const score = Number(raw);

    if (raw === '' || Number.isNaN(score) || score < 0 || score > 100) {
      alert('Score must be between 0 and 100.');
      return;
    }

    setSavingScores((prev) => ({ ...prev, [enrollmentId]: true }));

    try {
      const res = await apiFetch(`/api/assessments/${assignmentId}/results`, {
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

      setScores((prev) => ({ ...prev, [enrollmentId]: score }));
    } catch (err) {
      alert(err.message || 'Could not save score.');
    } finally {
      setSavingScores((prev) => ({ ...prev, [enrollmentId]: false }));
    }
  };

  const downloadFile = async (fileURL, fileName) => {
    if (!fileURL) return;

    try {
      const res = await apiFetch(fileURL);
      if (!res.ok) throw new Error(`Download failed (${res.status}).`);

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || 'submission';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Could not download file.');
    }
  };

  const uploadMaterial = async (e) => {
    e.preventDefault();
    if (!assignmentId || !materialFile) return;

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

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || `Could not upload material (${res.status}).`);
      }

      setMaterialTitle('');
      setMaterialFile(null);
      await loadSelectedAssignment();
    } catch (err) {
      setMaterialError(err.message || 'Could not upload material.');
    } finally {
      setUploadingMaterial(false);
    }
  };

  const deleteMaterial = async (materialId) => {
    if (!window.confirm('Delete this material?')) return;

    try {
      const res = await apiFetch(
        `/api/assignments/${assignmentId}/materials/${materialId}`,
        { method: 'DELETE' }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || `Could not delete material (${res.status}).`);
      }

      await loadSelectedAssignment();
    } catch (err) {
      alert(err.message || 'Could not delete material.');
    }
  };

  if (loading) return <p className="dash-muted-text">Loading assignments...</p>;
  if (error && assignments.length === 0) return <p className="dash-error-text">{error}</p>;

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', alignItems: 'flex-start', marginBottom: '18px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Assignments</h3>
          <p className="dash-muted-text" style={{ margin: '5px 0 0' }}>
            Review submissions, download files, and grade the assignment directly.
          </p>
        </div>

        {assignments.length > 0 && (
          <select
            value={assignmentId}
            onChange={(e) => setAssignmentId(e.target.value)}
            style={{ padding: '8px 10px', minWidth: '220px' }}
          >
            {assignments.map((a) => {
              const id = getAssessmentId(a);
              return (
                <option key={id} value={id}>
                  {a.title ?? a.Title}
                </option>
              );
            })}
          </select>
        )}
      </div>

      {assignments.length === 0 ? (
        <div style={boxStyle}>
          <p className="dash-muted-text" style={{ margin: 0 }}>
            No assignments exist yet. Create an Assignment from the Assessments tab.
          </p>
        </div>
      ) : (
        <>
          <div style={{ ...boxStyle, marginBottom: '18px' }}>
            <h4 style={{ margin: '0 0 12px' }}>Assignment Materials</h4>

            {materialError && <p className="dash-error-text">{materialError}</p>}

            {materials.length === 0 ? (
              <p className="dash-muted-text">No materials uploaded.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                {materials.map((m) => {
                  const materialId = m.materialId ?? m.MaterialId;
                  const fileURL = m.fileURL ?? m.FileURL;
                  const title = m.title ?? m.Title ?? 'Material';

                  return (
                    <div
                      key={materialId}
                      style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center' }}
                    >
                      <button
                        type="button"
                        className="dash-widget-link"
                        style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
                        onClick={() => downloadFile(fileURL, title)}
                      >
                        <i className="fa-solid fa-file-arrow-down"></i> {title}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteMaterial(materialId)}
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#b42318' }}
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={uploadMaterial} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <input
                type="text"
                value={materialTitle}
                onChange={(e) => setMaterialTitle(e.target.value)}
                placeholder="Material title (optional)"
                style={{ padding: '7px' }}
              />
              <input
                type="file"
                onChange={(e) => setMaterialFile(e.target.files?.[0] || null)}
              />
              <button
                type="submit"
                className="btn-primary"
                disabled={!materialFile || uploadingMaterial}
                style={{ border: 'none', padding: '8px 12px', cursor: 'pointer' }}
              >
                {uploadingMaterial ? 'Uploading...' : 'Upload'}
              </button>
            </form>
          </div>

          {error && <p className="dash-error-text">{error}</p>}
          {loadingAssignment ? (
            <p className="dash-muted-text">Loading submissions...</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left' }}>
                    <th style={{ padding: '10px' }}>Student</th>
                    <th style={{ padding: '10px' }}>Student No.</th>
                    <th style={{ padding: '10px' }}>Submission</th>
                    <th style={{ padding: '10px' }}>Submitted</th>
                    <th style={{ padding: '10px' }}>Status</th>
                    <th style={{ padding: '10px', minWidth: '180px' }}>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((sub) => {
                    const enrollmentId = getEnrollmentId(sub);
                    const fileURL = sub.fileURL ?? sub.FileURL;
                    const fileTitle = sub.fileTitle ?? sub.FileTitle ?? 'Submission';
                    const isLate = sub.isLate ?? sub.IsLate;
                    const studentNumber = sub.studentNumber ?? sub.StudentNumber ?? '—';
                    const savedScore = scores[enrollmentId];
                    const draft = scoreDrafts[enrollmentId] ?? '';
                    const dirty = String(draft) !== String(savedScore ?? '');

                    return (
                      <tr key={sub.id ?? sub.ID} style={{ borderTop: '1px solid var(--border-color, #eee)' }}>
                        <td style={{ padding: '10px', fontWeight: 600 }}>{getStudentName(sub)}</td>
                        <td style={{ padding: '10px' }}>{studentNumber}</td>
                        <td style={{ padding: '10px' }}>
                          {fileURL ? (
                            <button
                              type="button"
                              className="dash-widget-link"
                              style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
                              onClick={() => downloadFile(fileURL, fileTitle)}
                            >
                              <i className="fa-solid fa-file-arrow-down"></i> {fileTitle}
                            </button>
                          ) : '—'}
                        </td>
                        <td style={{ padding: '10px' }}>
                          {new Date(sub.submittedAt ?? sub.SubmittedAt).toLocaleString()}
                        </td>
                        <td style={{ padding: '10px' }}>{isLate ? 'Late' : 'On time'}</td>
                        <td style={{ padding: '10px' }}>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={draft}
                              onChange={(e) => setScoreDrafts((prev) => ({
                                ...prev,
                                [enrollmentId]: e.target.value,
                              }))}
                              style={{ width: '82px', padding: '6px' }}
                            />
                            <span className="dash-muted-text">/100</span>
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={!dirty || savingScores[enrollmentId]}
                              onClick={() => saveScore(enrollmentId)}
                              style={{ border: 'none', padding: '6px 10px', cursor: dirty ? 'pointer' : 'default' }}
                            >
                              {savingScores[enrollmentId] ? 'Saving...' : savedScore == null ? 'Save' : 'Update'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {submissions.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ padding: '18px', textAlign: 'center' }}>
                        No submissions yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}

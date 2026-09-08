import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/api';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100MB limit

const getFileIconClass = (fileName = '') => {
  const ext = fileName.split('.').pop().toLowerCase();
  if (['doc', 'docx'].includes(ext)) return { icon: 'fa-file-word', color: '#2b579a' };
  if (['pdf'].includes(ext)) return { icon: 'fa-file-pdf', color: '#b30b00' };
  if (['zip', 'rar', '7z'].includes(ext)) return { icon: 'fa-file-zipper', color: '#6e6e6e' };
  if (['png', 'jpg', 'jpeg', 'svg'].includes(ext)) return { icon: 'fa-file-image', color: '#167c80' };
  return { icon: 'fa-file', color: '#2b579a' };
};

export default function AssignmentDetailsPage() {
  const { enrollmentId, assignmentId } = useParams();
  const navigate = useNavigate();

  const [details, setDetails] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        // GET /api/assignments/{id} (unmodified backend endpoint)
        const detailsRes = await apiFetch(`/api/assignments/${assignmentId}`, { method: 'GET' });
        if (!detailsRes.ok) throw new Error(`Status: ${detailsRes.status}`);
        const detailsData = await detailsRes.json();
        if (cancelled) return;
        setDetails(detailsData);

        // GET /api/assignments/{assignmentId}/submissions/{enrollmentId}
        const subRes = await apiFetch(
          `/api/assignments/${assignmentId}/submissions/${enrollmentId}`,
          { method: 'GET' }
        );

        if (subRes.status === 404) {
          if (!cancelled) setSubmission(null);
        } else if (subRes.ok) {
          const subData = await subRes.json();
          if (!cancelled) setSubmission(subData);
        } else {
          throw new Error(`Status: ${subRes.status}`);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (assignmentId && enrollmentId) {
      loadData();
    }

    return () => {
      cancelled = true;
    };
  }, [assignmentId, enrollmentId]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.size > MAX_FILE_SIZE_BYTES) {
      setSubmitError('File size exceeds the 100MB limit.');
      setPendingFile(null);
      return;
    }
    setSubmitError(null);
    setPendingFile(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!pendingFile) {
      setSubmitError('Please choose a file to submit!');
      return;
    }

    // Client-side guard for 100MB limit
    if (pendingFile.size > MAX_FILE_SIZE_BYTES) {
      setSubmitError('File size exceeds the 100MB limit.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const formData = new FormData();
      formData.append('File', pendingFile);
      const res = await apiFetch(
        `/api/assignments/${assignmentId}/submissions/${enrollmentId}`,
        { method: 'POST', body: formData }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || `Status: ${res.status}`);

      setSubmission(data);
      setPendingFile(null);
      setIsEditing(false);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // The download endpoint requires the same bearer token as every other API
  // call, so a plain <a href> can't be used - fetch it through apiFetch and
  // hand the browser a blob to save instead.
  const downloadFile = async (fileURL, fileName) => {
    try {
      const res = await apiFetch(fileURL, { method: 'GET' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || 'file';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Failed to download file: ${err.message}`);
    }
  };

  const handleDownloadSubmission = () => {
    if (!submission?.fileURL) return;
    downloadFile(submission.fileURL, submission.fileTitle || 'submission');
  };

  const handleRemove = async () => {
    if (!window.confirm("Are you sure you want to remove your submission?")) return;

    try {
      const res = await apiFetch(
        `/api/assignments/${assignmentId}/submissions/${enrollmentId}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      setSubmission(null);
      setPendingFile(null);
    } catch (err) {
      alert(`Failed to remove submission: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <main className="main-content moodle-assignment-container">
        <p>Loading assignment details...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-content moodle-assignment-container">
        <p style={{ color: 'red' }}>Couldn't load assignment: {error}</p>
        <button className="btn-moodle-sec" onClick={() => navigate('/my-courses')}>
          ← Back to Courses
        </button>
      </main>
    );
  }

  const deadlineText = details
    ? new Date(details.deadline).toLocaleString('en-GB', {
        weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : '';
  const deadlinePassed = details ? Date.now() > new Date(details.deadline).getTime() : false;
  const isOpen = details ? (!deadlinePassed || details.allowLateSubmission) : true;
  const canResubmit = !submission || (details && details.allowResubmission);

  const fileIconInfo = getFileIconClass(submission?.fileTitle || submission?.fileURL);

  return (
    <main className="main-content moodle-assignment-container">
      <div className="moodle-header">
        <h2 className="moodle-title">{details?.title || 'Assignment Details'}</h2>
        {details && (
          <>
            <p className="moodle-due-banner">
              <strong>Due date:</strong> {deadlineText}
            </p>
            <div className="moodle-description">
              <p>{details.description || 'No description provided.'}</p>
            </div>
          </>
        )}
      </div>

      {details && details.materials.length > 0 && (
        <div className="moodle-section">
          <h3>Materials</h3>
          <div className="moodle-file-list" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {details.materials.map((m) => {
              const iconInfo = getFileIconClass(m.title || m.fileURL);
              return (
                <a
                  key={m.materialId}
                  href="#"
                  onClick={(e) => { e.preventDefault(); downloadFile(m.fileURL, m.title); }}
                  className="moodle-file-badge"
                >
                  <i className={`fa-solid ${iconInfo.icon}`} style={{ color: iconInfo.color, fontSize: '1.2rem' }}></i>
                  <span>{m.title || 'material'}</span>
                </a>
              );
            })}
          </div>
        </div>
      )}

      {!isEditing && (
        <div className="moodle-section">
          <h3>Submission status</h3>
          <table className="moodle-status-table">
            <tbody>
              <tr>
                <th>Submission status</th>
                <td className={submission ? 'status-submitted' : 'status-no-attempt'}>
                  {submission ? 'Submitted for grading' : 'No attempt'}
                </td>
              </tr>
              <tr>
                <th>Due date</th>
                <td>{deadlineText}</td>
              </tr>
              <tr>
                <th>Time remaining</th>
                <td>{isOpen ? 'Assignment is open' : 'Assignment is closed'}</td>
              </tr>
              <tr>
                <th>Last modified</th>
                <td>{submission ? new Date(submission.submittedAt).toLocaleString() : '-'}</td>
              </tr>
              {submission?.isLate && (
                <tr>
                  <th>Late submission</th>
                  <td style={{ color: '#a01220' }}>Submitted after the deadline</td>
                </tr>
              )}
              <tr>
                <th>File submissions</th>
                <td>
                  {submission?.fileURL ? (
                    <a
                      href="#"
                      onClick={(e) => { e.preventDefault(); handleDownloadSubmission(); }}
                      className="moodle-file-badge"
                    >
                      <i className={`fa-solid ${fileIconInfo.icon}`} style={{ color: fileIconInfo.color, fontSize: '1.2rem' }}></i>
                      <span>{submission.fileTitle || 'submission'}</span>
                    </a>
                  ) : (
                    '-'
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="moodle-action-bar">
            {isOpen && canResubmit ? (
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn-moodle-pri" onClick={() => setIsEditing(true)}>
                  {submission ? 'Edit submission' : 'Add submission'}
                </button>
                {submission && (
                  <button className="btn-moodle-sec" onClick={handleRemove}>
                    Remove submission
                  </button>
                )}
              </div>
            ) : !isOpen ? (
              <p className="closed-msg">Submissions are closed for this assignment.</p>
            ) : (
              <p className="closed-msg">Resubmission is not allowed for this assignment.</p>
            )}
          </div>
        </div>
      )}

      {isEditing && (
        <form onSubmit={handleSave} className="moodle-section">
          <h3>File submissions</h3>
          <p className="moodle-file-info">
            Maximum file size: 100MB, maximum number of files: 1
          </p>
          {submitError && <p style={{ color: 'red' }}>{submitError}</p>}

          <div className="moodle-upload-box">
            <div className="moodle-dropzone">
              <input
                type="file"
                id="fileInput"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <label htmlFor="fileInput" className="dropzone-label">
                {pendingFile ? (
                  <div className="selected-file-preview">
                    <i className="fa-solid fa-file-arrow-up" style={{ fontSize: '2rem', color: '#a01220' }}></i>
                    <p><strong>Selected:</strong> {pendingFile.name}</p>
                  </div>
                ) : (
                  <>
                    <i className="fa-solid fa-arrow-down-long" style={{ fontSize: '2rem', color: '#888' }}></i>
                    <p>You can drag and drop files here to add them.</p>
                    <span className="btn-moodle-small">Choose File</span>
                  </>
                )}
              </label>
            </div>
          </div>

          <div className="moodle-action-bar" style={{ marginTop: '15px' }}>
            <button type="submit" className="btn-moodle-red" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save changes'}
            </button>
            <button
              type="button"
              className="btn-moodle-sec"
              onClick={() => {
                setIsEditing(false);
                setPendingFile(null);
                setSubmitError(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <br />
      <button
        className="btn-moodle-sec"
        style={{ marginTop: '20px' }}
        onClick={() => navigate(-1)}
      >
        ← Back
      </button>
    </main>
  );
}

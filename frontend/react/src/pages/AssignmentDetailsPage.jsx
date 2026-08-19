import React, { useState } from 'react';

export default function AssignmentDetailsPage({ assignment, setActivePage }) {
  const [isEditing, setIsEditing] = useState(false);
  const [submittedFile, setSubmittedFile] = useState(null);
  const [pendingFile, setPendingFile] = useState(null);
  const [lastModified, setLastModified] = useState(null);

  if (!assignment) {
    return (
      <main className="main-content">
        <p>No assignment selected.</p>
        <button className="btn-moodle-sec" onClick={() => setActivePage && setActivePage('my-courses')}>
          ← Back
        </button>
      </main>
    );
  }

  const handleSave = (e) => {
    e.preventDefault();
    if (!pendingFile && !submittedFile) {
      alert("Please choose a file to submit!");
      return;
    }
    if (pendingFile) {
      setSubmittedFile(pendingFile);
      setPendingFile(null);
    }
    setLastModified(new Date().toLocaleString());
    setIsEditing(false);
  };

  const handleRemove = () => {
    if (window.confirm("Are you sure you want to remove your submission?")) {
      setSubmittedFile(null);
      setPendingFile(null);
      setLastModified(null);
    }
  };

  return (
    <main className="main-content moodle-assignment-container">
      {/* Header */}
      <div className="moodle-header">
        <h2 className="moodle-title">{assignment.title}</h2>
        <p className="moodle-due-banner">
          <strong>Due date:</strong> {assignment.dueDate || 'Monday, 19 October 2026, 23:59'}
        </p>
        <div className="moodle-description">
          <p>{assignment.description || 'Please submit your solution file before the deadline.'}</p>
        </div>
      </div>

      {/* Submission Status Table Section */}
      {!isEditing && (
        <div className="moodle-section">
          <h3>Submission status</h3>
          <table className="moodle-status-table">
            <tbody>
              <tr>
                <th>Submission status</th>
                <td className={submittedFile ? "status-submitted" : "status-no-attempt"}>
                  {submittedFile ? "Submitted for grading" : "No attempt"}
                </td>
              </tr>
              <tr>
                <th>Grading status</th>
                <td>Not graded</td>
              </tr>
              <tr>
                <th>Due date</th>
                <td>{assignment.dueDate || 'Monday, 19 October 2026, 23:59'}</td>
              </tr>
              <tr>
                <th>Time remaining</th>
                <td>{assignment.isOpen !== false ? "Assignment is open" : "Assignment is closed"}</td>
              </tr>
              <tr>
                <th>Last modified</th>
                <td>{lastModified || '-'}</td>
              </tr>
              <tr>
                <th>File submissions</th>
                <td>
                  {submittedFile ? (
                    <div className="moodle-file-badge">
                      <i className="fa-solid fa-file-word" style={{ color: '#2b579a', fontSize: '1.2rem' }}></i>
                      <span>{submittedFile.name}</span>
                    </div>
                  ) : (
                    '-'
                  )}
                </td>
              </tr>
              <tr>
                <th>Submission comments</th>
                <td>
                  <span className="moodle-comments-toggle">► Comments (0)</span>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Buttons area */}
          <div className="moodle-action-bar">
            {assignment.isOpen !== false ? (
              !submittedFile ? (
                <button className="btn-moodle-pri" onClick={() => setIsEditing(true)}>
                  Add submission
                </button>
              ) : (
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="btn-moodle-pri" onClick={() => setIsEditing(true)}>
                    Edit submission
                  </button>
                  <button className="btn-moodle-sec" onClick={handleRemove}>
                    Remove submission
                  </button>
                </div>
              )
            ) : (
              <p className="closed-msg">Submissions are closed for this assignment.</p>
            )}
          </div>
        </div>
      )}

      {/* Upload Box (Add/Edit Mode) */}
      {isEditing && (
        <form onSubmit={handleSave} className="moodle-section">
          <h3>File submissions</h3>
          <p className="moodle-file-info">
            Maximum file size: 100MB, maximum number of files: 20
          </p>

          <div className="moodle-upload-box">
            <div className="moodle-toolbar">
              <span className="tb-icon">📄</span>
              <span className="tb-icon">📁</span>
              <span className="tb-icon">📥</span>
            </div>

            <div className="moodle-dropzone">
              <input 
                type="file" 
                id="fileInput" 
                style={{ display: 'none' }}
                onChange={(e) => setPendingFile(e.target.files[0])}
              />
              <label htmlFor="fileInput" className="dropzone-label">
                {(pendingFile || submittedFile) ? (
                  <div className="selected-file-preview">
                    <i className="fa-solid fa-file-arrow-up" style={{ fontSize: '2rem', color: '#a01220' }}></i>
                    <p><strong>Selected:</strong> {(pendingFile || submittedFile).name}</p>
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
            <button type="submit" className="btn-moodle-red">Save changes</button>
            <button 
              type="button" 
              className="btn-moodle-sec" 
              onClick={() => setIsEditing(false)}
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
        onClick={() => setActivePage && setActivePage('example1')}
      >
        ← Back to Course
      </button>
    </main>
  );
}
import React, { useState } from 'react';

export default function SubmissionsViewC() {
  const [submissions, setSubmissions] = useState([
    {
      id: 101,
      studentName: 'Joshgun Gasimli',
      submissionDate: 'Nov 19, 2026',
      fileName: 'frontend.pdf',
      grade: '',
      feedback: '',
      isSaved: false
    },
    {
      id: 102,
      studentName: 'Humay Harunova',
      submissionDate: 'Nov 20, 2026',
      fileName: 'frontend.zip',
      grade: '95',
      feedback: '',
      isSaved: true
    },
    {
    id: 103,
    studentName: 'Ibrahim Bayramov',
    submissionDate: 'Nov 20, 2026',
    fileName: 'Login.jsx',
    grade: '',
    feedback: 'Cok iyi ya!',
    isSaved: false
    }
  ]);

  const handleSubmissionChange = (subId, field, value) => {
    setSubmissions(submissions.map(sub => {
      if (sub.id === subId) {
        return { ...sub, [field]: value, isSaved: false };
      }
      return sub;
    }));
  };

  const handleSaveAssignmentGrade = (subId) => {
    const subToSave = submissions.find(s => s.id === subId);
    const numericGrade = Number(subToSave.grade);

    if (subToSave.grade !== '' && (numericGrade < 0 || numericGrade > 100)) {
      alert('Grade must be between 0 and 100.');
      return;
    }

    setSubmissions(submissions.map(sub => {
      if (sub.id === subId) {
        return { ...sub, isSaved: true };
      }
      return sub;
    }));

    alert(`Grade (${subToSave.grade || 'N/A'}) saved for ${subToSave.studentName}!`);
  };

  return (
    <section>
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ margin: 0 }}>Assignment Submissions</h3>
        <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#666' }}>
          Enter student grades (0–100), write feedback, and click <strong>Save</strong>.
        </p>
      </div>

      <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
            <th style={{ padding: '10px' }}>Student Name</th>
            <th style={{ padding: '10px' }}>Date</th>
            <th style={{ padding: '10px' }}>File</th>
            <th style={{ padding: '10px', width: '120px' }}>Grade (0-100)</th>
            <th style={{ padding: '10px' }}>Feedback</th>
            <th style={{ padding: '10px', width: '110px', textAlign: 'center' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((sub) => (
            <tr key={sub.id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '10px' }}><strong>{sub.studentName}</strong></td>
              <td style={{ padding: '10px', fontSize: '0.85rem' }}>{sub.submissionDate}</td>
              <td style={{ padding: '10px' }}>
                <a href="#file" onClick={(e) => e.preventDefault()} style={{ color: '#0066cc', textDecoration: 'underline', fontSize: '0.85rem' }}>
                  📄 {sub.fileName}
                </a>
              </td>
              <td style={{ padding: '10px' }}>
                <input 
                  type="number" 
                  min="0"
                  max="100"
                  step="1"
                  value={sub.grade}
                  onChange={(e) => handleSubmissionChange(sub.id, 'grade', e.target.value)}
                  placeholder="0-100"
                  style={{ width: '85px', padding: '6px', fontSize: '0.85rem', borderRadius: '4px', border: '1px solid #ccc' }}
                />
              </td>
              <td style={{ padding: '10px' }}>
                <input 
                  type="text" 
                  value={sub.feedback}
                  onChange={(e) => handleSubmissionChange(sub.id, 'feedback', e.target.value)}
                  placeholder="Add feedback..." 
                  style={{ width: '100%', padding: '6px', fontSize: '0.85rem', borderRadius: '4px', border: '1px solid #ccc' }}
                />
              </td>
              <td style={{ padding: '10px', textAlign: 'center' }}>
                <button
                  onClick={() => handleSaveAssignmentGrade(sub.id)}
                  style={{
                    padding: '6px 14px',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    border: 'none',
                    borderRadius: '4px',
                    background: sub.isSaved ? '#28a745' : '#645067',
                    color: '#fff',
                    fontWeight: '600'
                  }}
                >
                  {sub.isSaved ? 'Saved ✓' : 'Save'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
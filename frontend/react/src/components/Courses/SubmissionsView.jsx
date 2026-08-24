import React, { useState } from 'react';

export default function SubmissionsView({ initialSubmissions }) {
  const defaultSubmissions = [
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
      feedback: 'Çok iyi ya!',
      isSaved: false
    }
  ];

  const [submissions, setSubmissions] = useState(initialSubmissions || defaultSubmissions);
  const [searchTerm, setSearchTerm] = useState('');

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

  const filteredSubmissions = submissions.filter(sub =>
    sub.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sub.fileName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <section style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111' }}>Assignment Submissions</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#666' }}>
            Enter student grades (0–100), write feedback, and click <strong>Save</strong>.
          </p>
        </div>

        <input
          type="text"
          placeholder="Filter by student or file..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            padding: '6px 12px',
            fontSize: '0.82rem',
            borderRadius: '4px',
            border: '1px solid #ccc',
            width: '220px'
          }}
        />
      </div>

      <div style={{ overflowX: 'auto', background: '#fff', borderRadius: '6px', border: '1px solid #e0e0e0' }}>
        <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f4f4f4', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>
              <th style={{ padding: '10px 12px', fontSize: '0.85rem' }}>Student Name</th>
              <th style={{ padding: '10px 12px', fontSize: '0.85rem' }}>Date</th>
              <th style={{ padding: '10px 12px', fontSize: '0.85rem' }}>File</th>
              <th style={{ padding: '10px 12px', fontSize: '0.85rem', width: '110px' }}>Grade (0-100)</th>
              <th style={{ padding: '10px 12px', fontSize: '0.85rem' }}>Feedback</th>
              <th style={{ padding: '10px 12px', fontSize: '0.85rem', width: '110px', textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredSubmissions.length > 0 ? (
              filteredSubmissions.map((sub) => (
                <tr key={sub.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px 12px', fontSize: '0.88rem' }}>
                    <strong>{sub.studentName}</strong>
                  </td>
                  <td style={{ padding: '10px 12px', fontSize: '0.82rem', color: '#555' }}>
                    {sub.submissionDate}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <a
                      href="#file"
                      onClick={(e) => e.preventDefault()}
                      style={{ color: '#0066cc', textDecoration: 'none', fontSize: '0.85rem', fontWeight: '500' }}
                    >
                      📄 {sub.fileName}
                    </a>
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={sub.grade}
                      onChange={(e) => handleSubmissionChange(sub.id, 'grade', e.target.value)}
                      placeholder="0-100"
                      style={{
                        width: '80px',
                        padding: '6px',
                        fontSize: '0.85rem',
                        borderRadius: '4px',
                        border: '1px solid #ccc'
                      }}
                    />
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <input
                      type="text"
                      value={sub.feedback}
                      onChange={(e) => handleSubmissionChange(sub.id, 'feedback', e.target.value)}
                      placeholder="Add feedback..."
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        fontSize: '0.85rem',
                        borderRadius: '4px',
                        border: '1px solid #ccc'
                      }}
                    />
                  </td>
                  <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                    <button
                      onClick={() => handleSaveAssignmentGrade(sub.id)}
                      style={{
                        padding: '6px 14px',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        border: 'none',
                        borderRadius: '4px',
                        background: sub.isSaved ? '#28a745' : '#a01220',
                        color: '#fff',
                        fontWeight: '600',
                        transition: 'background 0.2s ease'
                      }}
                    >
                      {sub.isSaved ? 'Saved ✓' : 'Save'}
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" style={{ padding: '16px', textAlign: 'center', color: '#888', fontSize: '0.85rem' }}>
                  No matching submissions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
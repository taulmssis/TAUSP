import React, { useState } from 'react';

export default function GradebookView({ courseData, userRole = 'instructor' }) {
  const isCoordinator = userRole === 'coordinator';

  const [gradeList, setGradeList] = useState([
    { id: 1, studentName: 'Joshgun Gasimli', studentId: '2742575', midterm: '52', final: '90' },
    { id: 2, studentName: 'Humay Harunova ', studentId: '2742542', midterm: '67', final: '98' },
    { id: 3, studentName: 'Aytac Huseynli', studentId: '2742552', midterm: '95', final: '100' }
  ]);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [examType, setExamType] = useState('midterm');
  const [gradeValue, setGradeValue] = useState('');

  const handleGradeSubmit = (e) => {
    e.preventDefault();
    setGradeList(gradeList.map(item => {
      if (item.studentId === selectedStudentId) {
        return { ...item, [examType]: gradeValue };
      }
      return item;
    }));
    setShowGradeModal(false);
    setSelectedStudentId('');
    setGradeValue('');
    alert('Grade saved to student profile!');
  };

  const handleApproveFinalGrades = () => {
    alert(`Final grades for ${courseData?.code || 'this course'} have been officially approved and published!`);
  };

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Gradebook Overview</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#666' }}>
            Student exam and final marks summary.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {/* Action shared by both roles */}
          <button 
            className="btn-primary" 
            style={{ padding: '8px 14px', fontSize: '0.8rem', cursor: 'pointer', border: 'none' }}
            onClick={() => setShowGradeModal(!showGradeModal)}
          >
            {showGradeModal ? 'Cancel' : '+ Submit / Edit Grade'}
          </button>

          {/* Coordinator-only Privilege */}
          {isCoordinator && (
            <button
              onClick={handleApproveFinalGrades}
              style={{
                padding: '8px 14px',
                fontSize: '0.8rem',
                cursor: 'pointer',
                border: 'none',
                backgroundColor: '#28a745',
                color: '#fff',
                borderRadius: '4px',
                fontWeight: '600'
              }}
            >
              ✓ Approve & Publish Grades
            </button>
          )}
        </div>
      </div>

      {showGradeModal && (
        <form onSubmit={handleGradeSubmit} style={{ background: '#f9f9f9', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #e0e0e0' }}>
          <h4 style={{ margin: '0 0 12px 0' }}>Submit Grade to Student Record</h4>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Select Student</label>
              <select 
                value={selectedStudentId} 
                onChange={(e) => setSelectedStudentId(e.target.value)}
                style={{ padding: '6px', fontSize: '0.85rem' }}
                required
              >
                <option value="">-- Choose Student --</option>
                {gradeList.map(s => (
                  <option key={s.studentId} value={s.studentId}>{s.studentName} ({s.studentId})</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>Assessment Type</label>
              <select value={examType} onChange={(e) => setExamType(e.target.value)} style={{ padding: '6px', fontSize: '0.85rem' }}>
                <option value="midterm">Midterm</option>
                <option value="final">Final Exam</option>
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
          <button type="submit" className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem', border: 'none', cursor: 'pointer', background: '#28a745', color: '#fff', borderRadius: '4px' }}>
            Submit Grade
          </button>
        </form>
      )}

      <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
            <th style={{ padding: '10px' }}>ID</th>
            <th style={{ padding: '10px' }}>Student Name</th>
            <th style={{ padding: '10px' }}>Midterm</th>
            <th style={{ padding: '10px' }}>Final</th>
          </tr>
        </thead>
        <tbody>
          {gradeList.map((st) => (
            <tr key={st.id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '10px' }}>{st.studentId}</td>
              <td style={{ padding: '10px' }}>{st.studentName}</td>
              <td style={{ padding: '10px' }}>{st.midterm !== null ? st.midterm : '-'}</td>
              <td style={{ padding: '10px' }}>{st.final !== null ? st.final : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
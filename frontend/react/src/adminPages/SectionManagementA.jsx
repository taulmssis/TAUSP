import React, { useState } from 'react';

const INSTRUCTOR_POOL = [
  'Prof. Dr. Saul Goodman',
  'Dr. Sarah Johnson',
  'Dr. Michael Brown',
  'Unassigned',
];

const INITIAL_SECTIONS = [
  { id: 1, course: 'CNGB 111', sectionCode: '01', semester: 'Fall 2026', instructor: 'Prof. Dr. Saul Goodman' },
  { id: 2, course: 'CNGB 111', sectionCode: '02', semester: 'Fall 2026', instructor: 'Prof. Dr. Saul Goodman' },
  { id: 3, course: 'CNGB 310', sectionCode: '01', semester: 'Fall 2026', instructor: 'Unassigned' },
];

export default function SectionManagementA() {
  const [sections, setSections] = useState(INITIAL_SECTIONS);
  const [showAdd, setShowAdd] = useState(false);
  const [newCourse, setNewCourse] = useState('');
  const [newSectionCode, setNewSectionCode] = useState('');
  const [newSemester, setNewSemester] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newCourse.trim() || !newSectionCode.trim()) return;
    setSections([
      ...sections,
      {
        id: Date.now(),
        course: newCourse.trim(),
        sectionCode: newSectionCode.trim(),
        semester: newSemester.trim(),
        instructor: 'Unassigned',
      },
    ]);
    setNewCourse('');
    setNewSectionCode('');
    setNewSemester('');
    setShowAdd(false);
  };

  const handleDelete = (id) => {
    setSections(sections.filter((s) => s.id !== id));
  };

  const handleAssign = (id, instructor) => {
    setSections(sections.map((s) => (s.id === id ? { ...s, instructor } : s)));
  };

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Section Management</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '+ Add Section'}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        Course sections and instructor staffing.
      </p>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input type="text" placeholder="Course code" value={newCourse} onChange={(e) => setNewCourse(e.target.value)} className="db-input" required style={{ width: '160px' }} />
          <input type="text" placeholder="Section code" value={newSectionCode} onChange={(e) => setNewSectionCode(e.target.value)} className="db-input" required style={{ width: '140px' }} />
          <input type="text" placeholder="Semester" value={newSemester} onChange={(e) => setNewSemester(e.target.value)} className="db-input" style={{ width: '160px' }} />
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Save</button>
        </form>
      )}

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Section</th>
              <th>Semester</th>
              <th>Instructor</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sections.map((s) => (
              <tr key={s.id}>
                <td>{s.course}</td>
                <td>{s.sectionCode}</td>
                <td>{s.semester || '—'}</td>
                <td>
                  <select
                    value={s.instructor}
                    onChange={(e) => handleAssign(s.id, e.target.value)}
                    className="db-input"
                  >
                    {INSTRUCTOR_POOL.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(s.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {sections.length === 0 && (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No sections.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import React, { useState } from 'react';

const INITIAL_COURSES = [
  { id: 1, code: 'CNGB 111', name: 'Introduction to Computer Engineering', credits: 4, department: 'Computer Engineering' },
  { id: 2, code: 'CNGB 213', name: 'Advanced Computer Networks', credits: 3, department: 'Computer Engineering' },
  { id: 3, code: 'CNGB 310', name: 'Operating Systems', credits: 4, department: 'Computer Science' },
];

export default function CourseManagementA() {
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newCredits, setNewCredits] = useState('');
  const [newDepartment, setNewDepartment] = useState('');

  const filteredCourses = courses.filter(
    (c) =>
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;
    setCourses([
      ...courses,
      {
        id: Date.now(),
        code: newCode.trim(),
        name: newName.trim(),
        credits: Number(newCredits) || 0,
        department: newDepartment.trim(),
      },
    ]);
    setNewCode('');
    setNewName('');
    setNewCredits('');
    setNewDepartment('');
    setShowAdd(false);
  };

  const handleDelete = (id) => {
    setCourses(courses.filter((c) => c.id !== id));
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
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Course Management</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '+ Add Course'}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        All courses offered across the university.
      </p>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input type="text" placeholder="Course code" value={newCode} onChange={(e) => setNewCode(e.target.value)} className="db-input" required style={{ width: '120px' }} />
          <input type="text" placeholder="Course name" value={newName} onChange={(e) => setNewName(e.target.value)} className="db-input" required style={{ flex: 1, minWidth: '200px' }} />
          <input type="number" placeholder="Credits" value={newCredits} onChange={(e) => setNewCredits(e.target.value)} className="db-input" style={{ width: '90px' }} />
          <input type="text" placeholder="Department" value={newDepartment} onChange={(e) => setNewDepartment(e.target.value)} className="db-input" style={{ width: '180px' }} />
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Save</button>
        </form>
      )}

      <input
        type="text"
        placeholder="Search by code or name..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="db-input"
        style={{ width: '280px', marginBottom: '16px' }}
      />

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Course Name</th>
              <th>Credits</th>
              <th>Department</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredCourses.map((c) => (
              <tr key={c.id}>
                <td>{c.code}</td>
                <td>{c.name}</td>
                <td>{c.credits}</td>
                <td>{c.department || '—'}</td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(c.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {filteredCourses.length === 0 && (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No courses matched your query.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

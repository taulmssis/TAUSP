import React, { useState } from 'react';

const INITIAL_DEPARTMENTS = [
  { id: 1, name: 'Computer Engineering', faculty: 'Faculty of Engineering', head: 'Prof. Dr. Saul Goodman' },
  { id: 2, name: 'Computer Science', faculty: 'Faculty of Engineering', head: 'Dr. Sarah Johnson' },
];

export default function DepartmentManagementA() {
  const [departments, setDepartments] = useState(INITIAL_DEPARTMENTS);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newFaculty, setNewFaculty] = useState('');
  const [newHead, setNewHead] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setDepartments([
      ...departments,
      { id: Date.now(), name: newName.trim(), faculty: newFaculty.trim(), head: newHead.trim() },
    ]);
    setNewName('');
    setNewFaculty('');
    setNewHead('');
    setShowAdd(false);
  };

  const handleDelete = (id) => {
    setDepartments(departments.filter((d) => d.id !== id));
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
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Department Management</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '+ Add Department'}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        Departments across the university.
      </p>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
          <input
            type="text"
            placeholder="Department name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="db-input"
            required
            style={{ flex: 1 }}
          />
          <input
            type="text"
            placeholder="Faculty"
            value={newFaculty}
            onChange={(e) => setNewFaculty(e.target.value)}
            className="db-input"
            style={{ flex: 1 }}
          />
          <input
            type="text"
            placeholder="Department head"
            value={newHead}
            onChange={(e) => setNewHead(e.target.value)}
            className="db-input"
            style={{ flex: 1 }}
          />
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Save</button>
        </form>
      )}

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Department Name</th>
              <th>Faculty</th>
              <th>Department Head</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {departments.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td>
                <td>{d.faculty || '—'}</td>
                <td>{d.head || '—'}</td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(d.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {departments.length === 0 && (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No departments.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

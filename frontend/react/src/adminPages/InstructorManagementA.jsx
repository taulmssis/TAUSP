import React, { useState } from 'react';

const INITIAL_INSTRUCTORS = [
  { id: 1, name: 'Prof. Dr. Saul Goodman', department: 'Computer Engineering', email: 'sogoodman@tau.edu.az' },
  { id: 2, name: 'Dr. Sarah Johnson', department: 'Computer Science', email: 'sjohnson@tau.edu.az' },
  { id: 3, name: 'Dr. Michael Brown', department: 'Computer Science', email: 'mbrown@tau.edu.az' },
];

export default function InstructorManagementA() {
  const [instructors, setInstructors] = useState(INITIAL_INSTRUCTORS);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDepartment, setNewDepartment] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const filteredInstructors = instructors.filter((i) =>
    i.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setInstructors([
      ...instructors,
      { id: Date.now(), name: newName.trim(), department: newDepartment.trim(), email: newEmail.trim() },
    ]);
    setNewName('');
    setNewDepartment('');
    setNewEmail('');
    setShowAdd(false);
  };

  const handleDelete = (id) => {
    setInstructors(instructors.filter((i) => i.id !== id));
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
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Instructor Management</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '+ Add Instructor'}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        Instructor accounts across the university.
      </p>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input type="text" placeholder="Full name" value={newName} onChange={(e) => setNewName(e.target.value)} className="db-input" required style={{ flex: 1, minWidth: '200px' }} />
          <input type="text" placeholder="Department" value={newDepartment} onChange={(e) => setNewDepartment(e.target.value)} className="db-input" style={{ width: '200px' }} />
          <input type="email" placeholder="Email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="db-input" style={{ width: '220px' }} />
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Save</button>
        </form>
      )}

      <input
        type="text"
        placeholder="Search by name..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="db-input"
        style={{ width: '280px', marginBottom: '16px' }}
      />

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Department</th>
              <th>Email</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredInstructors.map((i) => (
              <tr key={i.id}>
                <td>{i.name}</td>
                <td>{i.department || '—'}</td>
                <td>{i.email || '—'}</td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(i.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {filteredInstructors.length === 0 && (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No instructors matched your query.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

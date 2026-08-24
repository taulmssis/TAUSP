import React, { useState } from 'react';

const INITIAL_FACULTIES = [
  { id: 1, name: 'Faculty of Engineering', dean: 'Prof. Dr. Saul Goodman' },
  { id: 2, name: 'Faculty of Economics and Administrative Sciences', dean: 'Prof. Dr. Jane Cole' },
];

export default function FacultyManagementA() {
  const [faculties, setFaculties] = useState(INITIAL_FACULTIES);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDean, setNewDean] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setFaculties([...faculties, { id: Date.now(), name: newName.trim(), dean: newDean.trim() }]);
    setNewName('');
    setNewDean('');
    setShowAdd(false);
  };

  const handleDelete = (id) => {
    setFaculties(faculties.filter((f) => f.id !== id));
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
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Faculty Management</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '+ Add Faculty'}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        Faculties across the university.
      </p>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
          <input
            type="text"
            placeholder="Faculty name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="db-input"
            required
            style={{ flex: 1 }}
          />
          <input
            type="text"
            placeholder="Dean"
            value={newDean}
            onChange={(e) => setNewDean(e.target.value)}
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
              <th>Faculty Name</th>
              <th>Dean</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {faculties.map((f) => (
              <tr key={f.id}>
                <td>{f.name}</td>
                <td>{f.dean || '—'}</td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(f.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {faculties.length === 0 && (
              <tr>
                <td colSpan="3" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No faculties.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

export default function InstructorManagementA() {
  const [instructors, setInstructors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newPersonId, setNewPersonId] = useState('');
  const [newDepartmentId, setNewDepartmentId] = useState('');

  async function loadAll() {
    try {
      const [instrRes, deptRes, peopleRes] = await Promise.all([
        apiFetch('/api/instructors', { method: 'GET' }),
        apiFetch('/api/departments', { method: 'GET' }),
        apiFetch('/api/people?pageSize=500', { method: 'GET' }),
      ]);
      if (!instrRes.ok) throw new Error(`Status: ${instrRes.status}`);
      if (!deptRes.ok) throw new Error(`Status: ${deptRes.status}`);
      if (!peopleRes.ok) throw new Error(`Status: ${peopleRes.status}`);
      setInstructors(await instrRes.json());
      setDepartments(await deptRes.json());
      setPeople(await peopleRes.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  const filteredInstructors = instructors.filter((i) =>
    `${i.firstName} ${i.lastName}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/instructors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personId: Number(newPersonId),
          departmentId: Number(newDepartmentId),
        }),
      });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      setNewPersonId('');
      setNewDepartmentId('');
      setShowAdd(false);
      await loadAll();
    } catch (err) {
      alert(`Could not create instructor: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this instructor?')) return;
    try {
      const res = await apiFetch(`/api/instructors/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      await loadAll();
    } catch (err) {
      alert(`Could not delete instructor: ${err.message}`);
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load instructors: {error}</div>;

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
          <select value={newPersonId} onChange={(e) => setNewPersonId(e.target.value)} className="db-input" required style={{ flex: 1, minWidth: '200px' }}>
            <option value="">Select person...</option>
            {people.map((p) => (
              <option key={p.personId} value={p.personId}>{p.firstName} {p.lastName}</option>
            ))}
          </select>
          <select value={newDepartmentId} onChange={(e) => setNewDepartmentId(e.target.value)} className="db-input" required style={{ width: '200px' }}>
            <option value="">Select department...</option>
            {departments.map((d) => (
              <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>
            ))}
          </select>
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
              <th>Phone</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredInstructors.map((i) => (
              <tr key={i.instructorId}>
                <td>{i.firstName} {i.lastName}</td>
                <td>{i.departmentName}</td>
                <td>{i.universityEmail || '—'}</td>
                <td>{i.phone || '—'}</td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(i.instructorId)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {filteredInstructors.length === 0 && (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No instructors matched your query.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
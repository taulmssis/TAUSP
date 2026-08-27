import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

export default function StudentManagementA() {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newPersonId, setNewPersonId] = useState('');
  const [newDepartmentId, setNewDepartmentId] = useState('');
  const [newAdmissionDate, setNewAdmissionDate] = useState('');

  async function loadAll() {
    try {
      const [studRes, deptRes, peopleRes] = await Promise.all([
        apiFetch('/api/students', { method: 'GET' }),
        apiFetch('/api/departments', { method: 'GET' }),
        apiFetch('/api/people?pageSize=500', { method: 'GET' }),
      ]);
      if (!studRes.ok) throw new Error(`Status: ${studRes.status}`);
      if (!deptRes.ok) throw new Error(`Status: ${deptRes.status}`);
      if (!peopleRes.ok) throw new Error(`Status: ${peopleRes.status}`);
      setStudents(await studRes.json());
      setDepartments(await deptRes.json());
      setPeople(await peopleRes.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  const filteredStudents = students.filter(
    (st) =>
      `${st.firstName} ${st.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      st.studentNumber.includes(searchQuery)
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personId: Number(newPersonId),
          departmentId: Number(newDepartmentId),
          admissionDate: newAdmissionDate,
          currentCGPA: null,
        }),
      });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      setNewPersonId('');
      setNewDepartmentId('');
      setNewAdmissionDate('');
      setShowAdd(false);
      await loadAll();
    } catch (err) {
      alert(`Could not create student: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      const res = await apiFetch(`/api/students/${id}/delete`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      await loadAll();
    } catch (err) {
      alert(`Could not delete student: ${err.message}`);
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load students: {error}</div>;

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
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Student Management</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '+ Add Student'}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        University-wide student roster and accounts.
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
          <input type="date" value={newAdmissionDate} onChange={(e) => setNewAdmissionDate(e.target.value)} className="db-input" required />
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Save</button>
        </form>
      )}

      <input
        type="text"
        placeholder="Search by name or ID..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="db-input"
        style={{ width: '280px', marginBottom: '16px' }}
      />

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>CGPA</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((st) => (
              <tr key={st.id}>
                <td>{st.studentNumber}</td>
                <td>{st.firstName} {st.lastName}</td>
                <td>{st.departmentName}</td>
                <td>{st.currentCGPA ?? '—'}</td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(st.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {filteredStudents.length === 0 && (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No students matched your query.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

const GRADE_SYSTEMS = ['METUSystem', 'ITUSystem', 'HacettepeSystem'];

export default function DepartmentManagementA() {
  const [departments, setDepartments] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBelongedUni, setNewBelongedUni] = useState('');
  const [newFacultyId, setNewFacultyId] = useState('');
  const [newGradeSystem, setNewGradeSystem] = useState(GRADE_SYSTEMS[0]);
  const [newUniversityID, setNewUniversityID] = useState('1');

  async function loadAll() {
    try {
      const [deptRes, facRes] = await Promise.all([
        apiFetch('/api/departments', { method: 'GET' }),
        apiFetch('/api/Faculties', { method: 'GET' }),
      ]);
      if (!deptRes.ok) throw new Error(`Status: ${deptRes.status}`);
      if (!facRes.ok) throw new Error(`Status: ${facRes.status}`);
      setDepartments(await deptRes.json());
      setFaculties(await facRes.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  const facultyName = (facultyId) =>
    faculties.find((f) => f.facultyId === facultyId)?.facultyName || `Faculty #${facultyId}`;

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentName: newName.trim(),
          belongedUni: newBelongedUni.trim(),
          facultyId: Number(newFacultyId),
          gradeSystem: newGradeSystem,
          universityID: Number(newUniversityID),
          departmentHeadId: null,
        }),
      });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      setNewName('');
      setNewBelongedUni('');
      setNewFacultyId('');
      setShowAdd(false);
      await loadAll();
    } catch (err) {
      alert(`Could not create department: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this department?')) return;
    try {
      const res = await apiFetch(`/api/departments/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      await loadAll();
    } catch (err) {
      alert(`Could not delete department: ${err.message}`);
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load departments: {error}</div>;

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
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input type="text" placeholder="Department name" value={newName} onChange={(e) => setNewName(e.target.value)} className="db-input" required style={{ width: '200px' }} />
          <input type="text" placeholder="Belonged university" value={newBelongedUni} onChange={(e) => setNewBelongedUni(e.target.value)} className="db-input" required style={{ width: '180px' }} />
          <select value={newFacultyId} onChange={(e) => setNewFacultyId(e.target.value)} className="db-input" required>
            <option value="">Select faculty...</option>
            {faculties.map((f) => (
              <option key={f.facultyId} value={f.facultyId}>{f.facultyName}</option>
            ))}
          </select>
          <select value={newGradeSystem} onChange={(e) => setNewGradeSystem(e.target.value)} className="db-input">
            {GRADE_SYSTEMS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <input type="number" placeholder="University ID" value={newUniversityID} onChange={(e) => setNewUniversityID(e.target.value)} className="db-input" required style={{ width: '110px' }} />
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Save</button>
        </form>
      )}

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Department Name</th>
              <th>Belonged University</th>
              <th>Faculty</th>
              <th>Grade System</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {departments.map((d) => (
              <tr key={d.departmentId}>
                <td>{d.departmentName}</td>
                <td>{d.belongedUni}</td>
                <td>{facultyName(d.facultyId)}</td>
                <td>{d.gradeSystem}</td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(d.departmentId)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {departments.length === 0 && (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No departments.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

export default function CourseManagementA() {
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newCredits, setNewCredits] = useState('');
  const [newEcts, setNewEcts] = useState('');
  const [newDepartmentId, setNewDepartmentId] = useState('');

  async function loadAll() {
    try {
      const [courseRes, deptRes] = await Promise.all([
        apiFetch('/api/courses', { method: 'GET' }),
        apiFetch('/api/departments', { method: 'GET' }),
      ]);
      if (!courseRes.ok) throw new Error(`Status: ${courseRes.status}`);
      if (!deptRes.ok) throw new Error(`Status: ${deptRes.status}`);
      setCourses(await courseRes.json());
      setDepartments(await deptRes.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  const filteredCourses = courses.filter(
    (c) =>
      c.courseCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.courseName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseName: newName.trim(),
          courseCode: newCode.trim(),
          departmentID: Number(newDepartmentId),
          tauCredits: Number(newCredits),
          ectsCredits: Number(newEcts),
        }),
      });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      setNewCode('');
      setNewName('');
      setNewCredits('');
      setNewEcts('');
      setNewDepartmentId('');
      setShowAdd(false);
      await loadAll();
    } catch (err) {
      alert(`Could not create course: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this course?')) return;
    try {
      const res = await apiFetch(`/api/courses/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      await loadAll();
    } catch (err) {
      alert(`Could not delete course: ${err.message}`);
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load courses: {error}</div>;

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
          <select value={newDepartmentId} onChange={(e) => setNewDepartmentId(e.target.value)} className="db-input" required>
            <option value="">Select department...</option>
            {departments.map((d) => (
              <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>
            ))}
          </select>
          <input type="number" step="0.01" placeholder="TAU Credits" value={newCredits} onChange={(e) => setNewCredits(e.target.value)} className="db-input" style={{ width: '110px' }} />
          <input type="number" step="0.01" placeholder="ECTS Credits" value={newEcts} onChange={(e) => setNewEcts(e.target.value)} className="db-input" style={{ width: '110px' }} />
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
                <td>{c.courseCode}</td>
                <td>{c.courseName}</td>
                <td>{c.tauCredits} TAU / {c.ectsCredits} ECTS</td>
                <td>{c.departmentName}</td>
                <td>
                  <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(c.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {filteredCourses.length === 0 && (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No courses matched your query.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
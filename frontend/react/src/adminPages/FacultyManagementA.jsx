import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

export default function FacultyManagementA() {
  const [faculties, setFaculties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadFaculties() {
    try {
      const res = await apiFetch('/api/faculties', { method: 'GET' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      setFaculties(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadFaculties(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/faculties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Status: ${res.status}`);
      }
      setNewName('');
      setShowAdd(false);
      await loadFaculties();
    } catch (err) {
      alert(`Could not create faculty: ${err.message}`);
    } finally {
      setCreating(false);
    }
  };

  function startEditing(faculty) {
    setEditingId(faculty.facultyId);
    setEditName(faculty.name);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditName('');
  }

  const handleSaveEdit = async (facultyId) => {
    if (!editName.trim()) return;
    setSaving(true);
    try {
      const res = await apiFetch(`/api/faculties/${facultyId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Status: ${res.status}`);
      }
      cancelEditing();
      await loadFaculties();
    } catch (err) {
      alert(`Could not update faculty: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (facultyId) => {
    if (!window.confirm('Delete this faculty?')) return;
    try {
      const res = await apiFetch(`/api/faculties/${facultyId}`, { method: 'DELETE' });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Status: ${res.status}`);
      }
      await loadFaculties();
    } catch (err) {
      alert(`Could not delete faculty: ${err.message}`);
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load faculties: {error}</div>;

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
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={creating}>
            {creating ? 'Saving...' : 'Save'}
          </button>
        </form>
      )}

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Faculty Name</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {faculties.map((f) => {
              const isEditingThisRow = editingId === f.facultyId;
              return (
                <tr key={f.facultyId}>
                  <td>
                    {isEditingThisRow ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="db-input"
                        style={{ width: '260px' }}
                      />
                    ) : (
                      f.name
                    )}
                  </td>
                  <td style={{ display: 'flex', gap: '6px' }}>
                    {isEditingThisRow ? (
                      <>
                        <button className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={saving} onClick={() => handleSaveEdit(f.facultyId)}>
                          {saving ? 'Saving...' : 'Save'}
                        </button>
                        <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} onClick={cancelEditing}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="db-btn" style={{ background: '#0275d8', color: '#fff' }} onClick={() => startEditing(f)}>
                          Rename
                        </button>
                        <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(f.facultyId)}>
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
            {faculties.length === 0 && (
              <tr>
                <td colSpan="2" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No faculties.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

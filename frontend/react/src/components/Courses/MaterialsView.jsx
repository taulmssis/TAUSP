import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../../utils/api';

// Real, backend-wired course materials list (title + link), replacing the previous
// weekly-calendar mock UI that had no corresponding backend model. Backed by the
// CourseMaterial entity via MaterialsController (GET/POST /api/sections/{id}/materials,
// DELETE /api/materials/{id}).
export default function MaterialsView({ courseData, sectionId: sectionIdProp }) {
  const sectionId = sectionIdProp || courseData?.sectionId || courseData?.id;

  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const fetchMaterials = useCallback(async () => {
    if (!sectionId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/sections/${sectionId}/materials`, { method: 'GET' });
      if (!res.ok) throw new Error(`Failed to load materials (${res.status})`);
      const data = await res.json();
      setMaterials(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Error loading materials.');
    } finally {
      setLoading(false);
    }
  }, [sectionId]);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!title || !materialUrl) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await apiFetch(`/api/sections/${sectionId}/materials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, materialUrl }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to add material (${res.status})`);
      }

      setTitle('');
      setMaterialUrl('');
      await fetchMaterials();
    } catch (err) {
      setSubmitError(err.message || 'Failed to add material.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    if (!window.confirm('Are you sure you want to delete this material?')) return;
    try {
      const res = await apiFetch(`/api/materials/${materialId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete material');
      await fetchMaterials();
    } catch (err) {
      alert(err.message || 'Error deleting material');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111' }}>Course Materials</h3>
        <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#666' }}>
          Links to syllabi, lecture notes, and other resources for this section.
        </p>
      </div>

      <form onSubmit={handleAddMaterial} style={{ background: '#f9f9f9', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #e0e0e0' }}>
        <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem' }}>Add New Material</h4>
        {submitError && <p style={{ color: 'red', fontSize: '0.85rem' }}>{submitError}</p>}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Material Title (e.g., Lecture 1 Slides)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ padding: '8px', flex: '1', minWidth: '200px', border: '1px solid #ccc', borderRadius: '4px' }}
            required
          />
          <input
            type="url"
            placeholder="Material URL (e.g., https://...)"
            value={materialUrl}
            onChange={(e) => setMaterialUrl(e.target.value)}
            style={{ padding: '8px', flex: '1', minWidth: '200px', border: '1px solid #ccc', borderRadius: '4px' }}
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          style={{ padding: '8px 16px', border: 'none', cursor: submitting ? 'not-allowed' : 'pointer', background: '#a01220', color: '#fff', borderRadius: '4px', fontWeight: 600 }}
        >
          {submitting ? 'Adding...' : 'Add Material'}
        </button>
      </form>

      {loading && <p>Loading course materials...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {!loading && !error && (
        materials.length === 0 ? (
          <p style={{ color: '#666' }}>No materials uploaded for this section yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {materials.map((item) => (
              <li key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderBottom: '1px solid #eee' }}>
                <div>
                  <strong>{item.title}</strong>
                  {item.uploadedAt && (
                    <span style={{ fontSize: '0.75rem', color: '#888', marginLeft: '10px' }}>
                      {new Date(item.uploadedAt).toLocaleDateString()}
                    </span>
                  )}
                  <br />
                  <a href={item.materialUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem', color: '#a01220' }}>
                    {item.materialUrl}
                  </a>
                </div>
                <button
                  onClick={() => handleDeleteMaterial(item.id)}
                  style={{ padding: '4px 8px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}

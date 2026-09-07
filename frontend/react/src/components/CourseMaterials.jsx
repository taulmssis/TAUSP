import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';

export default function CourseMaterials({ courseData }) {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const sectionId = courseData?.sectionId || courseData?.SectionID || courseData?.id || courseData?.ID;

  const fetchMaterials = useCallback(async () => {
    if (!sectionId) return;
    setLoading(true);
    setError('');

    try {
      const res = await apiFetch(`/api/sections/${sectionId}/materials`);
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to load materials (${res.status})`);
      }
      const data = await res.json();
      setMaterials(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching materials:', err);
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
    if (!title || !materialUrl || !sectionId) return;

    setSubmitting(true);
    setSubmitError('');

    try {
      // Matches CourseMaterialCreateDto: { Title, MaterialUrl }
      const res = await apiFetch(`/api/sections/${sectionId}/materials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          materialUrl: materialUrl.trim()
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || errData?.title || `Failed to add material (${res.status})`);
      }

      setTitle('');
      setMaterialUrl('');
      await fetchMaterials();
    } catch (err) {
      setSubmitError(err.message || 'Failed to upload material');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    if (!window.confirm('Are you sure you want to delete this material?')) return;

    try {
      const res = await apiFetch(`/api/materials/${materialId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || 'Failed to delete material');
      }

      await fetchMaterials();
    } catch (err) {
      alert(err.message || 'Error deleting material');
    }
  };

  if (loading) return <p style={{ padding: '16px' }}>Loading course materials...</p>;

  return (
    <section className="materials-section" style={{ padding: '16px' }}>
      <h3>Course Materials</h3>

      {/* Upload Form */}
      <form onSubmit={handleAddMaterial} style={{ background: '#f9f9f9', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid #e0e0e0' }}>
        <h4 style={{ margin: '0 0 12px 0' }}>Upload New Material</h4>
        {submitError && <p style={{ color: 'red', fontSize: '0.85rem' }}>{submitError}</p>}
        
        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Material Title (e.g., Lecture 1 Slides)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ padding: '8px', flex: '1', minWidth: '200px' }}
            required
          />
          <input
            type="url"
            placeholder="Material URL (e.g., https://...)"
            value={materialUrl}
            onChange={(e) => setMaterialUrl(e.target.value)}
            style={{ padding: '8px', flex: '1', minWidth: '200px' }}
            required
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary"
          style={{ padding: '8px 16px', border: 'none', cursor: 'pointer', background: '#007bff', color: '#fff', borderRadius: '4px' }}
        >
          {submitting ? 'Uploading...' : 'Add Material'}
        </button>
      </form>

      {/* Materials List */}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {materials.length === 0 ? (
        <p style={{ color: '#666' }}>No materials uploaded for this section yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {materials.map((item) => {
            // Flexible resolution for C# PascalCase or JSON camelCase properties
            const id = item.id ?? item.Id ?? item.ID;
            const itemTitle = item.title ?? item.Title;
            const url = item.materialURL ?? item.materialUrl ?? item.MaterialURL;
            const uploadedAt = item.uploadedAt ?? item.UploadedAt;

            return (
              <li key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderBottom: '1px solid #eee' }}>
                <div>
                  <strong>{itemTitle}</strong>
                  {uploadedAt && (
                    <span style={{ fontSize: '0.75rem', color: '#888', marginLeft: '10px' }}>
                      {new Date(uploadedAt).toLocaleDateString()}
                    </span>
                  )}
                  <br />
                  <a href={url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem', color: '#007bff' }}>
                    {url}
                  </a>
                </div>
                <button
                  onClick={() => handleDeleteMaterial(id)}
                  style={{ padding: '4px 8px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

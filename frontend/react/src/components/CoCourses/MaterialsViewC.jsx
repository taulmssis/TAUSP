import React, { useEffect, useRef, useState } from 'react';
import { apiFetch } from "../../utils/api";

export default function MaterialsViewC({ courseData }) {
  const fileInputRef = useRef(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  // Extract section or course ID safely across backend casing patterns
  const activeSectionId =
    courseData?.id ||
    courseData?.ID ||
    courseData?.sectionId ||
    courseData?.SectionID;

  const fetchMaterials = async () => {
    if (!activeSectionId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch(`/api/sections/${activeSectionId}/materials`);
      if (!response.ok) {
        throw new Error(`Failed to fetch materials (${response.status})`);
      }
      const data = await response.json();
      setMaterials(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      console.error('Error loading materials:', err);
      setError(err.message || 'Failed to load course materials.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [activeSectionId]);

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile || !activeSectionId) return;

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('sectionId', activeSectionId);

    setUploading(true);
    setError(null);

    try {
      const response = await apiFetch(`/api/sections/${activeSectionId}/materials`, {
        method: 'POST',
        // Omit Content-Type header so browser automatically sets multipart/form-data boundary
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.message || `Upload failed with status ${response.status}`);
      }

      await fetchMaterials();
    } catch (err) {
      console.error('Error uploading file:', err);
      setError(err.message || 'File upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (materialId) => {
    if (!window.confirm('Are you sure you want to delete this material?')) return;

    try {
      const response = await apiFetch(`/api/materials/${materialId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete material.');
      }

      setMaterials((prev) => prev.filter((m) => (m.id || m.ID) !== materialId));
    } catch (err) {
      console.error('Error deleting material:', err);
      setError(err.message || 'Could not delete item.');
    }
  };

  return (
    <section>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px'
        }}
      >
        <h3 style={{ margin: 0 }}>Course Materials</h3>

        <div>
          <button
            className="btn-primary"
            onClick={handleUploadClick}
            disabled={uploading}
            style={{
              padding: '6px 12px',
              fontSize: '0.8rem',
              border: 'none',
              borderRadius: '4px',
              cursor: uploading ? 'not-allowed' : 'pointer'
            }}
          >
            {uploading ? 'Uploading...' : '+ Upload File'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>
      </div>

      <p style={{ marginTop: 0, fontSize: '0.85rem', color: '#666' }}>
        Lecture slides, syllabi, and reading resources.
      </p>

      {error && <p style={{ color: 'red', fontSize: '0.85rem' }}>{error}</p>}

      {loading ? (
        <p style={{ fontSize: '0.85rem', color: '#666' }}>Loading materials...</p>
      ) : materials.length === 0 ? (
        <p style={{ fontSize: '0.85rem', color: '#888', marginTop: '16px' }}>
          No course materials uploaded yet.
        </p>
      ) : (
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {materials.map((item, index) => {
            const materialId = item.id || item.ID || index;
            const fileName = item.fileName || item.name || item.title || 'Untitled Document';
            const downloadUrl = item.fileUrl || item.url || `/api/materials/${materialId}/download`;

            return (
              <div
                key={materialId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  border: '1px solid #eee',
                  borderRadius: '4px',
                  backgroundColor: '#fafafa'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📄</span>
                  <a
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: '0.875rem',
                      color: '#0056b3',
                      textDecoration: 'none',
                      fontWeight: '500'
                    }}
                  >
                    {fileName}
                  </a>
                </div>

                <button
                  onClick={() => handleDelete(materialId)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#d9534f',
                    cursor: 'pointer',
                    fontSize: '0.8rem'
                  }}
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

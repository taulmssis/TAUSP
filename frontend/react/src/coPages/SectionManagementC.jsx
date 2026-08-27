import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';

export default function SectionManagementC() {
  const [sections, setSections] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  // Assign-staff modal state
  const [activeSectionId, setActiveSectionId] = useState(null);
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSections = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/instructors/me/department/sections', { method: 'GET' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      const baseSections = await res.json();

      const withDetails = await Promise.all(
        baseSections.map(async (s) => {
          const [detailsRes, rosterRes] = await Promise.all([
            apiFetch(`/api/sections/${s.id}`, { method: 'GET' }),
            apiFetch(`/api/enrollments/by-section/${s.id}`, { method: 'GET' }),
          ]);

          const details = detailsRes.ok ? await detailsRes.json() : null;
          const roster = rosterRes.ok ? await rosterRes.json() : [];

          return {
            id: s.id,
            courseCode: s.courseCode,
            section: s.sectionCode,
            capacity: s.capacity,
            assignees: (details?.staff || []).map((st) => ({
              personId: st.personID,
              name: `${st.firstName} ${st.lastName}`,
              role: st.role,
            })),
            students: (roster || []).map((e) => ({ id: e.studentID, name: `${e.studentFirstName} ${e.studentLastName}` })),
          };
        })
      );

      setSections(withDetails);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSections();

    // Populate the assign-staff dropdown from the department's real instructor roster.
    apiFetch('/api/instructors/me/department/instructors', { method: 'GET' })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setInstructors(Array.isArray(data) ? data : []))
      .catch(() => setInstructors([]));
  }, [loadSections]);

  const openAssignModal = (sectionId) => {
    setActionError(null);
    setSelectedPersonId('');
    setActiveSectionId(sectionId);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPersonId || !activeSectionId) return;

    setSubmitting(true);
    setActionError(null);
    try {
      const res = await apiFetch(`/api/sections/${activeSectionId}/staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personID: Number(selectedPersonId), role: 'Instructor' }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || `Failed to assign staff (${res.status})`);
      }

      setActiveSectionId(null);
      setSelectedPersonId('');
      await loadSections();
    } catch (err) {
      setActionError(err.message || 'Failed to assign staff.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveStaff = async (sectionId, personId) => {
    if (!window.confirm('Remove this staff member from the section?')) return;

    try {
      const res = await apiFetch(`/api/sections/${sectionId}/staff/${personId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || `Failed to remove staff (${res.status})`);
      }
      await loadSections();
    } catch (err) {
      alert(err.message || 'Failed to remove staff.');
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load sections: {error}</div>;

  const activeSection = sections.find((s) => s.id === activeSectionId) || null;

  return (
    <div style={{ padding: '24px', flex: 1, backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      <style>{`
        .sec-card { background: #fff; border: 1px solid #dee2e6; border-radius: 8px; padding: 16px; margin-bottom: 16px; }
        .sec-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
        .sec-btn { padding: 6px 12px; border-radius: 4px; border: 1px solid #ced4da; background: #fff; font-size: 0.82rem; cursor: pointer; font-weight: 500; }
        .sec-btn:hover { background: #f1f3f5; }
        .btn-purple { background: #7b2cbf; color: #fff; border: none; }
        .btn-purple:hover { background: #6a23a6; }
        .role-badge { display: inline-flex; align-items: center; gap: 6px; background: #e8f4f8; border: 1px solid #bce1ec; padding: 3px 8px; border-radius: 4px; margin-right: 8px; font-size: 0.8rem; }
        .role-tag { font-size: 0.72rem; background: #1d6f8a; color: #fff; padding: 1px 5px; border-radius: 3px; }
        .remove-staff-btn { background: none; border: none; color: #dc3545; cursor: pointer; font-weight: bold; font-size: 0.9rem; padding: 0 2px; line-height: 1; }
        .remove-staff-btn:hover { color: #a71d2a; }
        .student-chip { display: inline-block; background: #f1f3f5; padding: 3px 8px; border-radius: 4px; font-size: 0.78rem; margin: 2px 4px 2px 0; color: #495057; }
      `}</style>

      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#212529', fontWeight: 600 }}>
          Section Management & Staff Allocation
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#6c757d' }}>
          Assign or remove instructors for your department's sections. Changes are saved immediately.
        </p>
      </div>

      <div>
        {sections.length === 0 && (
          <p style={{ color: '#6c757d' }}>No sections found for your department.</p>
        )}
        {sections.map((sec) => (
          <div key={sec.id} className="sec-card">
            <div className="sec-header">
              <div>
                <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#212529' }}>
                  {sec.courseCode} — Section {sec.section}
                </div>
                <div style={{ fontSize: '0.82rem', color: '#6c757d', marginTop: '4px' }}>
                  Capacity: {sec.students.length}/{sec.capacity} Students Enrolled
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="sec-btn btn-purple" onClick={() => openAssignModal(sec.id)}>
                  + Assign Instructor
                </button>
              </div>
            </div>

            <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #f1f3f5', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
              <strong style={{ fontSize: '0.8rem', color: '#495057', marginRight: '6px' }}>Assigned Staff: </strong>
              {sec.assignees.length === 0 ? (
                <span style={{ fontSize: '0.8rem', color: '#dc3545', fontStyle: 'italic' }}>Unassigned</span>
              ) : (
                sec.assignees.map((a) => (
                  <span key={a.personId} className="role-badge">
                    <span>{a.name}</span>
                    <span className="role-tag">{a.role}</span>
                    <button
                      className="remove-staff-btn"
                      title="Remove Staff"
                      onClick={() => handleRemoveStaff(sec.id, a.personId)}
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>

            <div style={{ marginTop: '10px' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#6c757d', marginBottom: '4px' }}>
                Enrolled Roster ({sec.students.length}):
              </div>
              <div>
                {sec.students.length === 0 ? (
                  <span style={{ fontSize: '0.78rem', color: '#adb5bd', fontStyle: 'italic' }}>No students currently in section</span>
                ) : (
                  sec.students.map((st) => (
                    <span key={st.id} className="student-chip">
                      {st.name} ({st.id})
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Staff Assignment Modal */}
      {activeSection && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1050 }}>
          <div style={{ background: '#fff', borderRadius: '6px', width: '480px', margin: 'auto', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e9ecef', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#333', fontWeight: 500 }}>
                Assign instructor to {activeSection.courseCode} (Sec {activeSection.section})
              </h3>
              <button onClick={() => setActiveSectionId(null)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#aaa' }}>×</button>
            </div>

            <form onSubmit={handleAssignSubmit} style={{ padding: '20px' }}>
              {actionError && <p style={{ color: 'red', fontSize: '0.85rem', marginBottom: '12px' }}>{actionError}</p>}

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#444', marginBottom: '6px' }}>
                  Select instructor from your department
                </label>
                <select
                  value={selectedPersonId}
                  onChange={(e) => setSelectedPersonId(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '0.9rem' }}
                  required
                >
                  <option value="">Select an instructor...</option>
                  {instructors.map((inst) => (
                    <option key={inst.personId} value={inst.personId}>
                      {inst.firstName} {inst.lastName}
                    </option>
                  ))}
                </select>
                <p style={{ fontSize: '0.75rem', color: '#888', marginTop: '6px' }}>
                  Teaching-assistant assignment isn't available here yet - there's no backend directory
                  of TA-eligible people to pick from, only registered instructors.
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '12px', borderTop: '1px solid #eee' }}>
                <button type="button" onClick={() => setActiveSectionId(null)} style={{ padding: '8px 16px', borderRadius: '4px', border: '1px solid #ccc', background: '#e9ecef', color: '#333', cursor: 'pointer', fontSize: '0.88rem' }}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting} style={{ padding: '8px 16px', borderRadius: '4px', border: 'none', background: '#c8102e', color: '#fff', cursor: submitting ? 'not-allowed' : 'pointer', fontSize: '0.88rem', fontWeight: 500 }}>
                  {submitting ? 'Assigning...' : 'Assign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

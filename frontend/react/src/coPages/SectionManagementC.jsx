import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';
import '../pages/DashboardPage.css';

// SectionRole enum values are Instructor / TeachingAssistant (no space) - the
// value sent to the backend must match the enum name exactly, so the space
// only lives in the display label.
const ROLE_OPTIONS = [
  { value: 'Instructor', label: 'Instructor' },
  { value: 'TeachingAssistant', label: 'Teaching Assistant' },
];
const ROLE_LABELS = ROLE_OPTIONS.reduce((acc, r) => ({ ...acc, [r.value]: r.label }), {});

export default function SectionManagementC() {
  const [sections, setSections] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Staff Assignment Modal State
  const [activeSection, setActiveSection] = useState(null);
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [assignedRole, setAssignedRole] = useState('Instructor');
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');

  // Tracks which staff row is mid-removal, so only that row's button disables
  // (keyed "sectionId:personId" since the same personId can appear on several sections).
  const [removingKey, setRemovingKey] = useState(null);

  // Re-fetches one section's live staff list from the source of truth (GET
  // /api/sections/{id}) after an add/remove, instead of trusting local state to
  // stay in sync with what the backend actually persisted.
  const refreshSectionStaff = useCallback(async (sectionId) => {
    const res = await apiFetch(`/api/sections/${sectionId}`, { method: 'GET' });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.staff || []).map((st) => ({
      personId: st.personID,
      name: `${st.firstName} ${st.lastName}`,
      role: st.role,
    }));
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [sectionsRes, instructorsRes] = await Promise.all([
          apiFetch('/api/instructors/me/department/sections', { method: 'GET' }),
          apiFetch('/api/instructors/me/department/instructors', { method: 'GET' }),
        ]);
        if (!sectionsRes.ok) throw new Error(`Status: ${sectionsRes.status}`);
        const sectionsData = await sectionsRes.json();

        if (instructorsRes.ok) {
          const instructorsData = await instructorsRes.json();
          setInstructors(
            instructorsData.map((i) => ({ personId: i.personID, name: `${i.firstName} ${i.lastName}` }))
          );
        }

        const withDetails = await Promise.all(
          sectionsData.map(async (s) => {
            const [rosterRes, staff] = await Promise.all([
              apiFetch(`/api/enrollments/by-section/${s.id}`, { method: 'GET' }),
              refreshSectionStaff(s.id),
            ]);
            const roster = rosterRes.ok ? await rosterRes.json() : [];
            return {
              id: s.id,
              courseCode: s.courseCode,
              section: s.sectionCode,
              capacity: s.capacity,
              staff: staff || [],
              students: roster.map((e) => ({ id: e.studentID, name: `${e.studentFirstName} ${e.studentLastName}` })),
            };
          })
        );
        setSections(withDetails);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [refreshSectionStaff]);

  // Staff Removal - calls the real endpoint and reconciles from the backend's
  // response rather than assuming the removal succeeded.
  const handleRemoveStaff = async (secId, personId) => {
    const key = `${secId}:${personId}`;
    setRemovingKey(key);
    try {
      const res = await apiFetch(`/api/sections/${secId}/staff/${personId}`, { method: 'DELETE' });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to remove staff member (${res.status})`);
      }
      const staff = await refreshSectionStaff(secId);
      setSections((prev) => prev.map((sec) => (sec.id === secId ? { ...sec, staff: staff || sec.staff } : sec)));
    } catch (err) {
      alert(`Could not remove staff member: ${err.message}`);
    } finally {
      setRemovingKey(null);
    }
  };

  // Staff Assignment - calls the real endpoint; the backend rejects duplicates,
  // non-instructors assigned as Instructor, etc., and that error surfaces in the modal.
  const handleAssignRoleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPersonId || !activeSection) return;

    setAssigning(true);
    setAssignError('');

    try {
      const res = await apiFetch(`/api/sections/${activeSection.id}/staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personID: Number(selectedPersonId), role: assignedRole }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || `Failed to assign staff (${res.status})`);
      }

      const staff = await refreshSectionStaff(activeSection.id);
      setSections((prev) =>
        prev.map((sec) => (sec.id === activeSection.id ? { ...sec, staff: staff || sec.staff } : sec))
      );
      setActiveSection(null);
      setSelectedPersonId('');
      setAssignedRole('Instructor');
    } catch (err) {
      setAssignError(err.message || 'Error assigning staff.');
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return (
      <main className="main-content dash-page">
        <p className="dash-muted-text">Loading sections...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-content dash-page">
        <p className="dash-error-text">Couldn't load sections: {error}</p>
      </main>
    );
  }

  return (
    <main className="main-content dash-page">
      <style>{`
        .sec-card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: 4px; padding: 16px 18px; margin-bottom: 16px; }
        .sec-header { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
        .sec-btn { padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-main); font-size: 0.8rem; cursor: pointer; font-weight: 600; }
        .sec-btn:hover { background: var(--sidebar-bg); }
        .sec-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .sec-btn-primary { background: var(--topbar-bg); color: #fff; border: none; }
        .sec-btn-primary:hover { filter: brightness(0.92); }
        .role-badge { display: inline-flex; align-items: center; gap: 6px; background: var(--sidebar-bg); border: 1px solid var(--border-color); padding: 3px 8px 3px 10px; border-radius: 999px; margin: 0 8px 6px 0; font-size: 0.8rem; color: var(--text-main); }
        .role-tag { font-size: 0.66rem; font-weight: 700; background: var(--topbar-bg); color: #fff; padding: 1px 8px; border-radius: 999px; }
        .remove-staff-btn { background: none; border: none; color: #dc3545; cursor: pointer; font-weight: 700; font-size: 0.95rem; padding: 0 2px; line-height: 1; }
        .remove-staff-btn:hover { color: #a71d2a; }
        .remove-staff-btn:disabled { color: var(--text-muted); cursor: not-allowed; }
        .student-chip { display: inline-block; background: var(--sidebar-bg); padding: 3px 10px; border-radius: 999px; font-size: 0.76rem; margin: 2px 6px 2px 0; color: var(--text-main); }
        .sec-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1050; }
        .sec-modal { background: var(--card-bg); border-radius: 8px; width: 480px; margin: auto; box-shadow: 0 10px 30px rgba(0,0,0,0.2); overflow: hidden; }
        .sec-modal-head { padding: 16px 20px; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; }
        .sec-modal-close { background: none; border: none; font-size: 1.2rem; cursor: pointer; color: var(--text-muted); }
        .sec-field-label { display: block; font-size: 0.82rem; font-weight: 700; color: var(--text-main); margin-bottom: 6px; }
        .sec-select { width: 100%; padding: 8px 10px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 0.88rem; background: var(--card-bg); color: var(--text-main); }
        .sec-select:focus { outline: none; border-color: var(--topbar-bg); }
        .sec-modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 14px; margin-top: 4px; border-top: 1px solid var(--border-color); }
        .sec-btn-cancel { padding: 8px 16px; border-radius: 6px; border: 1px solid var(--border-color); background: var(--sidebar-bg); color: var(--text-main); cursor: pointer; font-size: 0.86rem; font-weight: 600; }
        .sec-btn-submit { padding: 8px 16px; border-radius: 6px; border: none; background: var(--topbar-bg); color: #fff; cursor: pointer; font-size: 0.86rem; font-weight: 700; }
        .sec-btn-submit:hover { filter: brightness(0.92); }
        .sec-btn-submit:disabled { opacity: 0.7; cursor: not-allowed; }
      `}</style>

      <header className="dash-header">
        <h2 className="dash-title">
          <i className="fa-solid fa-layer-group dash-title-icon"></i>
          Section Management & Staff Allocation
        </h2>
        <p className="dash-subtitle">Assign or remove staff for sections you head. Changes save immediately.</p>
      </header>

      <section className="dash-widget-box dash-section">
        <div className="dash-section-head">
          <h3 className="dash-section-title">
            <i className="fa-solid fa-book dash-section-icon"></i>
            Sections
            <span className="dash-count-pill">{sections.length}</span>
          </h3>
        </div>

        {sections.length === 0 ? (
          <div className="dash-empty-state">
            <p className="dash-empty-title">No sections found.</p>
            <p className="dash-empty-hint">Sections you head will show up here.</p>
          </div>
        ) : (
          sections.map((sec) => (
            <div key={sec.id} className="sec-card">
              <div className="sec-header">
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {sec.courseCode} — Section {sec.section}
                  </div>
                  <div className="dash-muted-text" style={{ marginTop: '4px' }}>
                    Capacity: {sec.students.length}/{sec.capacity} Students Enrolled
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button type="button" className="sec-btn sec-btn-primary" onClick={() => setActiveSection(sec)}>
                    + Assign Staff
                  </button>
                </div>
              </div>

              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                <strong style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginRight: '6px' }}>Assigned Staff:</strong>
                {sec.staff.length === 0 ? (
                  <span style={{ fontSize: '0.8rem', color: '#dc3545', fontStyle: 'italic' }}>Unassigned</span>
                ) : (
                  sec.staff.map((a) => {
                    const key = `${sec.id}:${a.personId}`;
                    return (
                      <span key={a.personId} className="role-badge">
                        <span>{a.name}</span>
                        <span className="role-tag">{ROLE_LABELS[a.role] || a.role}</span>
                        <button
                          type="button"
                          className="remove-staff-btn"
                          title="Remove Staff"
                          disabled={removingKey === key}
                          onClick={() => handleRemoveStaff(sec.id, a.personId)}
                        >
                          ×
                        </button>
                      </span>
                    );
                  })
                )}
              </div>

              <div style={{ marginTop: '10px' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Enrolled Roster ({sec.students.length}):
                </div>
                <div>
                  {sec.students.length === 0 ? (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No students currently in section</span>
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
          ))
        )}
      </section>

      {/* Staff Assignment Modal */}
      {activeSection && (
        <div className="sec-modal-overlay">
          <div className="sec-modal">
            <div className="sec-modal-head">
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-main)', fontWeight: 700 }}>
                Assign staff to {activeSection.courseCode} (Sec {activeSection.section})
              </h3>
              <button
                type="button"
                className="sec-modal-close"
                onClick={() => {
                  setActiveSection(null);
                  setAssignError('');
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAssignRoleSubmit} style={{ padding: '20px' }}>
              {assignError && <p style={{ color: 'red', fontSize: '0.85rem', marginTop: 0 }}>{assignError}</p>}

              <div style={{ marginBottom: '16px' }}>
                <label className="sec-field-label">Select instructor</label>
                <select
                  value={selectedPersonId}
                  onChange={(e) => setSelectedPersonId(e.target.value)}
                  className="sec-select"
                  required
                >
                  <option value="">Choose a person...</option>
                  {instructors.map((inst) => (
                    <option key={inst.personId} value={inst.personId}>{inst.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '4px' }}>
                <label className="sec-field-label">Assign role</label>
                <select
                  value={assignedRole}
                  onChange={(e) => setAssignedRole(e.target.value)}
                  className="sec-select"
                >
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role.value} value={role.value}>{role.label}</option>
                  ))}
                </select>
              </div>

              <div className="sec-modal-actions">
                <button
                  type="button"
                  className="sec-btn-cancel"
                  onClick={() => {
                    setActiveSection(null);
                    setAssignError('');
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="sec-btn-submit" disabled={assigning}>
                  {assigning ? 'Assigning...' : 'Assign staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

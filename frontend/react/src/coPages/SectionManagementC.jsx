import React, { useState } from 'react';

const INITIAL_SECTIONS = [
  {
    id: 1,
    courseCode: 'CNGB 111',
    section: '01',
    room: 'B-201',
    capacity: 60,
    assignees: [
      { id: 'a1', name: 'Prof. Dr. Saul Goodman', role: 'Instructor' },
      { id: 'a2', name: 'Aytaj Mammadova', role: 'Teaching Assistant' },
    ],
    students: [
      { id: '20230101', name: 'Aytaj Mammadova' },
      { id: '20230102', name: 'Hasanbey Aliyev' },
      { id: '20220305', name: 'Elvin Ismayilov' },
      { id: '20240012', name: 'Leyla Rahimli' },
    ],
  },
  {
    id: 2,
    courseCode: 'CNGB 213',
    section: '01',
    room: 'A-104',
    capacity: 40,
    assignees: [{ id: 'a3', name: 'Dr. Sarah Johnson', role: 'Instructor' }],
    students: [
      { id: '20230101', name: 'Aytaj Mammadova' },
      { id: '20220305', name: 'Elvin Ismayilov' },
    ],
  },
];

const FACULTY_DIRECTORY = [
  'Prof. Dr. Saul Goodman',
  'Dr. Sarah Johnson',
  'Dr. Michael Brown',
  'Aytaj Mammadova (TA)',
  'Hasanbey Aliyev (TA)',
];

const SYSTEM_ROLES = ['Instructor', 'Teaching Assistant'];

export default function SectionManagementC() {
  const [sections, setSections] = useState(INITIAL_SECTIONS);
  const [activeSection, setActiveSection] = useState(null);
  const [isDirty, setIsDirty] = useState(false); // Tracks unsaved changes
  const [isSaving, setIsSaving] = useState(false);

  // Enrolment Modal State
  const [selectedUser, setSelectedUser] = useState('');
  const [assignedRole, setAssignedRole] = useState('Instructor');

  // Single batch submission to future backend REST API / GraphQL endpoint
  const handleSaveAllChanges = async () => {
    setIsSaving(true);
    try {
      // Future API Call Example:
      // await axios.post('/api/sections/batch-update', { sections });
      console.log('Batch Payload submitting to backend:', sections);

      // Simulate API latency
      await new Promise((resolve) => setTimeout(resolve, 800));

      setIsDirty(false);
      alert('All section modifications and staff assignments saved successfully!');
    } catch (error) {
      console.error('Failed to sync changes:', error);
      alert('Failed to save changes.');
    } finally {
      setIsSaving(false);
    }
  };

  // Staff Removal Function
  const handleRemoveStaff = (secId, assigneeId) => {
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id === secId) {
          return {
            ...sec,
            assignees: sec.assignees.filter((a) => a.id !== assigneeId),
          };
        }
        return sec;
      })
    );
    setIsDirty(true);
  };

  // Automatic Equal Division of Students and Capacity
  const handleDivideSection = (secId) => {
    setSections((prev) => {
      const target = prev.find((s) => s.id === secId);
      if (!target) return prev;

      const currentStudents = target.students;
      const midpoint = Math.ceil(currentStudents.length / 2);

      const originalSectionStudents = currentStudents.slice(0, midpoint);
      const newSectionStudents = currentStudents.slice(midpoint);

      const nextSecNum = String(parseInt(target.section) + 1).padStart(2, '0');

      const updatedOriginal = {
        ...target,
        capacity: Math.floor(target.capacity / 2),
        students: originalSectionStudents,
      };

      const newDividedSection = {
        ...target,
        id: Date.now(),
        section: nextSecNum,
        capacity: Math.ceil(target.capacity / 2),
        assignees: [],
        students: newSectionStudents,
      };

      return prev.flatMap((s) =>
        s.id === secId ? [updatedOriginal, newDividedSection] : [s]
      );
    });
    setIsDirty(true);
  };

  // Merge sections under the same course
  const handleMergeSections = (courseCode) => {
    const courseSecs = sections.filter((s) => s.courseCode === courseCode);
    if (courseSecs.length < 2) return;

    const [first] = courseSecs;
    const combinedCapacity = courseSecs.reduce((sum, s) => sum + s.capacity, 0);

    const combinedStudentsMap = new Map();
    courseSecs.forEach((sec) => {
      sec.students.forEach((st) => combinedStudentsMap.set(st.id, st));
    });

    const mergedSection = {
      ...first,
      capacity: combinedCapacity,
      students: Array.from(combinedStudentsMap.values()),
    };

    setSections((prev) => [
      ...prev.filter((s) => s.courseCode !== courseCode),
      mergedSection,
    ]);
    setIsDirty(true);
  };

  // Enrolment Submission
  const handleAssignRoleSubmit = (e) => {
    e.preventDefault();
    if (!selectedUser || !activeSection) return;

    const newAssignee = {
      id: `assign_${Date.now()}`,
      name: selectedUser,
      role: assignedRole,
    };

    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id === activeSection.id) {
          return {
            ...sec,
            assignees: [...sec.assignees, newAssignee],
          };
        }
        return sec;
      })
    );
    setIsDirty(true);
    setActiveSection(null);
    setSelectedUser('');
  };

  return (
    <div style={{ padding: '24px', flex: 1, backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      <style>{`
        .sec-card { background: #fff; border: 1px solid #dee2e6; border-radius: 8px; padding: 16px; margin-bottom: 16px; }
        .sec-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
        .sec-btn { padding: 6px 12px; border-radius: 4px; border: 1px solid #ced4da; background: #fff; font-size: 0.82rem; cursor: pointer; font-weight: 500; }
        .sec-btn:hover { background: #f1f3f5; }
        .btn-purple { background: #7b2cbf; color: #fff; border: none; }
        .btn-purple:hover { background: #6a23a6; }
        .btn-save { background: #2b8a3e; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 0.9rem; }
        .btn-save:hover { background: #237032; }
        .btn-save:disabled { background: #adb5bd; cursor: not-allowed; }
        .role-badge { display: inline-flex; align-items: center; gap: 6px; background: #e8f4f8; border: 1px solid #bce1ec; padding: 3px 8px; border-radius: 4px; margin-right: 8px; font-size: 0.8rem; }
        .role-tag { font-size: 0.72rem; background: #1d6f8a; color: #fff; padding: 1px 5px; border-radius: 3px; }
        .remove-staff-btn { background: none; border: none; color: #dc3545; cursor: pointer; font-weight: bold; font-size: 0.9rem; padding: 0 2px; line-height: 1; }
        .remove-staff-btn:hover { color: #a71d2a; }
        .student-chip { display: inline-block; background: #f1f3f5; padding: 3px 8px; border-radius: 4px; font-size: 0.78rem; margin: 2px 4px 2px 0; color: #495057; }
        .unsaved-banner { background: #fff3bf; border: 1px solid #ffe066; color: #856404; padding: 8px 12px; border-radius: 6px; font-size: 0.82rem; margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between; }
      `}</style>

      {/* Header & Save Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#212529', fontWeight: 600 }}>
            Section Management & Staff Allocation
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#6c757d' }}>
            Modify local layout and assign staff. Click save to send all modifications to backend at once.
          </p>
        </div>

        <button
          className="btn-save"
          onClick={handleSaveAllChanges}
          disabled={!isDirty || isSaving}
        >
          {isSaving ? 'Syncing...' : isDirty ? 'Save All Changes to Server' : 'All Changes Saved'}
        </button>
      </div>

      {/* Unsaved Changes Warning */}
      {isDirty && (
        <div className="unsaved-banner">
          <span>⚠️ You have unsaved local section modifications. Click <strong>"Save All Changes to Server"</strong> to persist them.</span>
        </div>
      )}

      <div>
        {sections.map((sec) => (
          <div key={sec.id} className="sec-card">
            <div className="sec-header">
              <div>
                <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#212529' }}>
                  {sec.courseCode} — Section {sec.section}
                </div>
                <div style={{ fontSize: '0.82rem', color: '#6c757d', marginTop: '4px' }}>
                  Room: {sec.room} | Capacity: {sec.students.length}/{sec.capacity} Students Enrolled
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="sec-btn btn-purple" onClick={() => setActiveSection(sec)}>
                  + Assign Staff
                </button>
                <button className="sec-btn" onClick={() => handleDivideSection(sec.id)}>
                  Divide Section Equally
                </button>
                <button className="sec-btn" onClick={() => handleMergeSections(sec.courseCode)}>
                  Merge All {sec.courseCode}
                </button>
              </div>
            </div>

            <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #f1f3f5', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
              <strong style={{ fontSize: '0.8rem', color: '#495057', marginRight: '6px' }}>Assigned Staff: </strong>
              {sec.assignees.length === 0 ? (
                <span style={{ fontSize: '0.8rem', color: '#dc3545', fontStyle: 'italic' }}>Unassigned</span>
              ) : (
                sec.assignees.map((a) => (
                  <span key={a.id} className="role-badge">
                    <span>{a.name}</span>
                    <span className="role-tag">{a.role}</span>
                    <button
                      className="remove-staff-btn"
                      title="Remove Staff"
                      onClick={() => handleRemoveStaff(sec.id, a.id)}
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
                Enrol users into {activeSection.courseCode} (Sec {activeSection.section})
              </h3>
              <button onClick={() => setActiveSection(null)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#aaa' }}>×</button>
            </div>

            <form onSubmit={handleAssignRoleSubmit} style={{ padding: '20px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#444', marginBottom: '6px' }}>
                  Select user
                </label>
                <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '0.9rem' }}
                  required
                >
                  <option value="">Search user...</option>
                  {FACULTY_DIRECTORY.map((fac) => (
                    <option key={fac} value={fac}>{fac}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#444', marginBottom: '6px' }}>
                  Assign role
                </label>
                <select
                  value={assignedRole}
                  onChange={(e) => setAssignedRole(e.target.value)}
                  style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '0.9rem' }}
                >
                  {SYSTEM_ROLES.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '12px', borderTop: '1px solid #eee' }}>
                <button type="button" onClick={() => setActiveSection(null)} style={{ padding: '8px 16px', borderRadius: '4px', border: '1px solid #ccc', background: '#e9ecef', color: '#333', cursor: 'pointer', fontSize: '0.88rem' }}>
                  Cancel
                </button>
                <button type="submit" style={{ padding: '8px 16px', borderRadius: '4px', border: 'none', background: '#c8102e', color: '#fff', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 500 }}>
                  Enrol selected users
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
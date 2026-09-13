import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';

const ROLES = ['Instructor', 'TeachingAssistant'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function MeetingRow({ meeting, onChange, onRemove }) {
    return (
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
            <select
                className="db-input"
                value={meeting.dayOfWeek}
                onChange={(e) => onChange({ ...meeting, dayOfWeek: e.target.value })}
                style={{ width: '130px' }}
            >
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input
                type="time"
                className="db-input"
                value={meeting.startTime}
                onChange={(e) => onChange({ ...meeting, startTime: e.target.value })}
                required
            />
            <span style={{ color: '#6c757d' }}>to</span>
            <input
                type="time"
                className="db-input"
                value={meeting.endTime}
                onChange={(e) => onChange({ ...meeting, endTime: e.target.value })}
                required
            />
            <button
                type="button"
                onClick={onRemove}
                title="Remove this meeting time"
                style={{ background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
            >
                ×
            </button>
        </div>
    );
}

function MeetingsEditor({ meetings, setMeetings }) {
    const addRow = () =>
        setMeetings([...meetings, { dayOfWeek: 'Monday', startTime: '09:00', endTime: '09:50' }]);

    const updateRow = (index, next) =>
        setMeetings(meetings.map((m, i) => (i === index ? next : m)));

    const removeRow = (index) =>
        setMeetings(meetings.filter((_, i) => i !== index));

    return (
        <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#495057' }}>
                Meeting Hours
            </label>
            {meetings.length === 0 && (
                <p style={{ fontSize: '0.8rem', color: '#6c757d', margin: '0 0 8px' }}>
                    No meeting times set yet - the section won't show up on students' calendars until you add at least one.
                </p>
            )}
            {meetings.map((m, i) => (
                <MeetingRow
                    key={i}
                    meeting={m}
                    onChange={(next) => updateRow(i, next)}
                    onRemove={() => removeRow(i)}
                />
            ))}
            <button
                type="button"
                className="db-btn"
                onClick={addRow}
                style={{ background: '#e9ecef', color: '#212529' }}
            >
                + Add meeting time
            </button>
        </div>
    );
}

function formatMeetingsForDisplay(meetings) {
    if (!meetings || meetings.length === 0) return <span style={{ color: '#adb5bd' }}>No hours set</span>;
    return meetings
        .map((m) => `${m.dayOfWeek.slice(0, 3)} ${m.startTime.slice(0, 5)}-${m.endTime.slice(0, 5)}`)
        .join(', ');
}

export default function SectionManagementA() {
    const [searchParams] = useSearchParams();
    const highlightedSectionId = searchParams.get('sectionId');
    const highlightedRowRef = useRef(null);

    const [sections, setSections] = useState([]);
    const [courses, setCourses] = useState([]);
    const [semesters, setSemesters] = useState([]);
    const [people, setPeople] = useState([]);
    const [personIdToRole, setPersonIdToRole] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [showAdd, setShowAdd] = useState(false);
    const [newSectionCode, setNewSectionCode] = useState('');
    const [newCourseId, setNewCourseId] = useState('');
    const [newSemesterId, setNewSemesterId] = useState('');
    const [newCapacity, setNewCapacity] = useState('');
    const [newStaffPersonId, setNewStaffPersonId] = useState('');
    const [newStaffRole, setNewStaffRole] = useState(ROLES[0]);
    const [newMeetings, setNewMeetings] = useState([]);

    const [addStaffFor, setAddStaffFor] = useState(null);
    const [staffPersonId, setStaffPersonId] = useState('');
    const [staffRole, setStaffRole] = useState(ROLES[0]);

    // Edit modal state - prefilled from the section being edited.
    const [editingSection, setEditingSection] = useState(null);
    const [editSectionCode, setEditSectionCode] = useState('');
    const [editCapacity, setEditCapacity] = useState('');
    const [editMeetings, setEditMeetings] = useState([]);
    const [savingEdit, setSavingEdit] = useState(false);

    async function loadAll() {
        try {
            const [secRes, courseRes, semRes, peopleRes, usersRes] = await Promise.all([
                apiFetch('/api/sections', { method: 'GET' }),
                apiFetch('/api/courses', { method: 'GET' }),
                apiFetch('/api/semesters', { method: 'GET' }),
                apiFetch('/api/people?pageSize=500', { method: 'GET' }),
                apiFetch('/api/users', { method: 'GET' }),
            ]);
            if (!secRes.ok) throw new Error(`Status: ${secRes.status}`);
            if (!courseRes.ok) throw new Error(`Status: ${courseRes.status}`);
            if (!semRes.ok) throw new Error(`Status: ${semRes.status}`);
            if (!peopleRes.ok) throw new Error(`Status: ${peopleRes.status}`);
            if (!usersRes.ok) throw new Error(`Status: ${usersRes.status}`);
            setSections(await secRes.json());
            setCourses(await courseRes.json());
            setSemesters(await semRes.json());
            setPeople(await peopleRes.json());
            const usersData = await usersRes.json();
            const map = {};
            usersData.forEach((u) => { map[u.personID] = u.roleName; });
            setPersonIdToRole(map);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAll(); }, []);

    function getEligiblePeople(role) {
        return people.filter((p) => {
            const personRole = personIdToRole[p.personId];
            if (role === 'Instructor') return personRole === 'Instructor' || personRole === 'DepartmentHead';
            if (role === 'TeachingAssistant') return personRole === 'Student';
            return true;
        });
    }

    // "09:00" (from <input type="time">) -> "09:00:00" (TimeOnly's JSON shape).
    const toApiMeetings = (meetings) =>
        meetings.map((m) => ({
            dayOfWeek: m.dayOfWeek,
            startTime: `${m.startTime}:00`,
            endTime: `${m.endTime}:00`,
        }));

    // "09:00:00" (TimeOnly's JSON shape) -> "09:00" (what <input type="time"> wants).
    const fromApiMeetings = (meetings) =>
        (meetings || []).map((m) => ({
            dayOfWeek: m.dayOfWeek,
            startTime: m.startTime.slice(0, 5),
            endTime: m.endTime.slice(0, 5),
        }));

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch('/api/sections', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sectionCode: newSectionCode.trim(),
                    courseID: Number(newCourseId),
                    semesterID: Number(newSemesterId),
                    capacity: Number(newCapacity),
                    staff: [{ personID: Number(newStaffPersonId), role: newStaffRole }],
                    meetings: toApiMeetings(newMeetings),
                }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.message || `Status: ${res.status}`);
            }
            setNewSectionCode('');
            setNewCourseId('');
            setNewSemesterId('');
            setNewCapacity('');
            setNewStaffPersonId('');
            setNewMeetings([]);
            setShowAdd(false);
            await loadAll();
        } catch (err) {
            alert(`Could not create section: ${err.message}`);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this section?')) return;
        try {
            const res = await apiFetch(`/api/sections/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            await loadAll();
        } catch (err) {
            alert(`Could not delete section: ${err.message}`);
        }
    };

    // Opens the edit modal, prefilled from the section's current values
    // (SectionDto now includes Meetings, so this is real saved data, not
    // a blank form).
    const openEdit = (section) => {
        setEditingSection(section);
        setEditSectionCode(section.sectionCode);
        setEditCapacity(String(section.capacity));
        setEditMeetings(fromApiMeetings(section.meetings));
    };

    const handleEditSave = async (e) => {
        e.preventDefault();
        setSavingEdit(true);
        try {
            const res = await apiFetch(`/api/sections/${editingSection.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sectionCode: editSectionCode.trim(),
                    capacity: Number(editCapacity),
                    meetings: toApiMeetings(editMeetings),
                }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.message || `Status: ${res.status}`);
            }
            setEditingSection(null);
            await loadAll();
        } catch (err) {
            alert(`Could not save section: ${err.message}`);
        } finally {
            setSavingEdit(false);
        }
    };

    const handleAddStaff = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch(`/api/sections/${addStaffFor}/staff`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ personID: Number(staffPersonId), role: staffRole }),
            });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            setAddStaffFor(null);
            setStaffPersonId('');
            await loadAll();
        } catch (err) {
            alert(`Could not add staff: ${err.message}`);
        }
    };

    const handleRemoveStaff = async (sectionId, personId) => {
        try {
            const res = await apiFetch(`/api/sections/${sectionId}/staff/${personId}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            await loadAll();
        } catch (err) {
            alert(`Could not remove staff: ${err.message}`);
        }
    };

    useEffect(() => {
        if (highlightedSectionId && highlightedRowRef.current) {
            highlightedRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [highlightedSectionId, sections]);

    if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load sections: {error}</div>;

    return (
        <div style={{ padding: '24px', flex: 1 }}>
            <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
        .db-row-highlighted { background: #fff3cd; }
        .staff-pill { display: inline-flex; align-items: center; gap: 4px; background: #e8f4f8; border: 1px solid #bce1ec; padding: 2px 8px; border-radius: 4px; margin: 2px 4px 2px 0; font-size: 0.78rem; }
      `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Section Management</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? 'Cancel' : '+ Add Section'}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                Course sections and instructor staffing.
            </p>

            {showAdd && (
                <form onSubmit={handleAdd} style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', padding: '16px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
                        <input type="text" placeholder="Section code" value={newSectionCode} onChange={(e) => setNewSectionCode(e.target.value)} className="db-input" required style={{ width: '120px' }} />
                        <select value={newCourseId} onChange={(e) => setNewCourseId(e.target.value)} className="db-input" required>
                            <option value="">Select course...</option>
                            {courses.map((c) => (
                                <option key={c.id} value={c.id}>{c.courseCode} — {c.courseName}</option>
                            ))}
                        </select>
                        <select value={newSemesterId} onChange={(e) => setNewSemesterId(e.target.value)} className="db-input" required>
                            <option value="">Select semester...</option>
                            {semesters.map((s) => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                        <input type="number" placeholder="Capacity" value={newCapacity} onChange={(e) => setNewCapacity(e.target.value)} className="db-input" required style={{ width: '100px' }} />
                        <select
                            value={newStaffRole}
                            onChange={(e) => { setNewStaffRole(e.target.value); setNewStaffPersonId(''); }}
                            className="db-input"
                        >
                            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <PersonSearchSelect people={getEligiblePeople(newStaffRole)} value={newStaffPersonId} onChange={setNewStaffPersonId} role={newStaffRole} />
                    </div>

                    <div style={{ borderTop: '1px solid #e9ecef', paddingTop: '12px', marginBottom: '14px' }}>
                        <MeetingsEditor meetings={newMeetings} setMeetings={setNewMeetings} />
                    </div>

                    <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Save</button>
                </form>
            )}

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>Course</th>
                            <th>Section</th>
                            <th>Semester</th>
                            <th>Capacity</th>
                            <th>Meeting Hours</th>
                            <th>Staff</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {sections.map((s) => (
                            <tr
                                key={s.id}
                                ref={highlightedSectionId && String(s.id) === highlightedSectionId ? highlightedRowRef : null}
                                className={highlightedSectionId && String(s.id) === highlightedSectionId ? 'db-row-highlighted' : ''}
                            >
                                <td>{s.courseName}</td>
                                <td>{s.sectionCode}</td>
                                <td>{s.semesterName}</td>
                                <td>{s.enrolledCount}/{s.capacity}</td>
                                <td style={{ fontSize: '0.8rem', color: '#495057' }}>
                                    {formatMeetingsForDisplay(s.meetings)}
                                </td>
                                <td>
                                    {s.staff.map((st) => (
                                        <span key={st.personId} className="staff-pill">
                                            {st.firstName} {st.lastName} ({st.role})
                                            <button onClick={() => handleRemoveStaff(s.id, st.personId)} style={{ background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                                        </span>
                                    ))}
                                    <button className="db-btn" style={{ background: '#7b2cbf', color: '#fff' }} onClick={() => setAddStaffFor(s.id)}>+ Staff</button>
                                </td>
                                <td style={{ whiteSpace: 'nowrap' }}>
                                    <button className="db-btn" style={{ background: '#3b7ddd', color: '#fff', marginRight: '6px' }} onClick={() => openEdit(s)}>
                                        Edit
                                    </button>
                                    <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(s.id)}>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {sections.length === 0 && (
                            <tr><td colSpan="7" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No sections.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {addStaffFor && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <form onSubmit={handleAddStaff} style={{ background: '#fff', padding: '20px', borderRadius: '6px', width: '360px' }}>
                        <h3 style={{ marginTop: 0 }}>Add Staff</h3>
                        <select
                            value={staffRole}
                            onChange={(e) => { setStaffRole(e.target.value); setStaffPersonId(''); }}
                            className="db-input"
                            style={{ width: '100%', marginBottom: '10px' }}
                        >
                            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <div style={{ marginBottom: '16px' }}>
                            <PersonSearchSelect people={getEligiblePeople(staffRole)} value={staffPersonId} onChange={setStaffPersonId} role={staffRole} width="100%" />
                        </div>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button type="button" className="db-btn" onClick={() => setAddStaffFor(null)}>Cancel</button>
                            <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Add</button>
                        </div>
                    </form>
                </div>
            )}

            {editingSection && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <form onSubmit={handleEditSave} style={{ background: '#fff', padding: '20px', borderRadius: '6px', width: '420px', maxHeight: '85vh', overflowY: 'auto' }}>
                        <h3 style={{ marginTop: 0 }}>
                            Edit Section — {editingSection.courseName}
                        </h3>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>Section code</label>
                                <input
                                    type="text"
                                    className="db-input"
                                    value={editSectionCode}
                                    onChange={(e) => setEditSectionCode(e.target.value)}
                                    style={{ width: '100%', boxSizing: 'border-box' }}
                                    required
                                />
                            </div>
                            <div style={{ width: '120px' }}>
                                <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>Capacity</label>
                                <input
                                    type="number"
                                    className="db-input"
                                    value={editCapacity}
                                    onChange={(e) => setEditCapacity(e.target.value)}
                                    style={{ width: '100%', boxSizing: 'border-box' }}
                                    required
                                />
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid #e9ecef', paddingTop: '12px', marginBottom: '16px' }}>
                            <MeetingsEditor meetings={editMeetings} setMeetings={setEditMeetings} />
                        </div>

                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button type="button" className="db-btn" onClick={() => setEditingSection(null)}>Cancel</button>
                            <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={savingEdit}>
                                {savingEdit ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

function PersonSearchSelect({ people, value, onChange, role, width = '220px' }) {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);

    const selectedPerson = people.find((p) => String(p.personId) === String(value));
    const placeholder = `Select ${role === 'Instructor' ? 'instructor' : 'student'}...`;

    const sortedPeople = [...people].sort((a, b) => {
        const lastCompare = a.lastName.localeCompare(b.lastName);
        if (lastCompare !== 0) return lastCompare;
        return a.firstName.localeCompare(b.firstName);
    });

    const filtered = sortedPeople.filter((p) =>
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(query.toLowerCase())
    );

    return (
        <div style={{ position: 'relative', width }}>
            <input
                type="text"
                className="db-input"
                style={{ width: '100%', boxSizing: 'border-box' }}
                placeholder={placeholder}
                value={open ? query : (selectedPerson ? `${selectedPerson.firstName} ${selectedPerson.lastName}` : '')}
                onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                onFocus={() => { setQuery(''); setOpen(true); }}
                onBlur={() => setTimeout(() => setOpen(false), 150)}
            />
            {open && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #ced4da', borderRadius: '4px', maxHeight: '220px', overflowY: 'auto', zIndex: 20, boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                    {filtered.length === 0 && (
                        <div style={{ padding: '8px 12px', color: '#6c757d', fontSize: '0.82rem' }}>No matches</div>
                    )}
                    {filtered.map((p) => (
                        <div
                            key={p.personId}
                            style={{ padding: '8px 12px', cursor: 'pointer', fontSize: '0.85rem' }}
                            onMouseDown={() => { onChange(String(p.personId)); setQuery(''); setOpen(false); }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f3f5'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = '#fff'; }}
                        >
                            {p.firstName} {p.lastName}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
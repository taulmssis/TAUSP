import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

const ROLES = ['Instructor', 'TeachingAssistant'];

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

export default function SectionManagementA() {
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

    const [addStaffFor, setAddStaffFor] = useState(null);
    const [staffPersonId, setStaffPersonId] = useState('');
    const [staffRole, setStaffRole] = useState(ROLES[0]);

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
                }),
            });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            setNewSectionCode('');
            setNewCourseId('');
            setNewSemesterId('');
            setNewCapacity('');
            setNewStaffPersonId('');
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
                <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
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
                            <th>Staff</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {sections.map((s) => (
                            <tr key={s.id}>
                                <td>{s.courseName}</td>
                                <td>{s.sectionCode}</td>
                                <td>{s.semesterName}</td>
                                <td>{s.enrolledCount}/{s.capacity}</td>
                                <td>
                                    {s.staff.map((st) => (
                                        <span key={st.personId} className="staff-pill">
                                            {st.firstName} {st.lastName} ({st.role})
                                            <button onClick={() => handleRemoveStaff(s.id, st.personId)} style={{ background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                                        </span>
                                    ))}
                                    <button className="db-btn" style={{ background: '#7b2cbf', color: '#fff' }} onClick={() => setAddStaffFor(s.id)}>+ Staff</button>
                                </td>
                                <td>
                                    <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(s.id)}>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {sections.length === 0 && (
                            <tr><td colSpan="6" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No sections.</td></tr>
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
        </div>
    );
}
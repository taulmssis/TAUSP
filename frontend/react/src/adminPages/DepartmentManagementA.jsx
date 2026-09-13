import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';

const GRADE_SYSTEMS = ['METUSystem', 'ITUSystem', 'HacettepeSystem'];
const INSTRUCTOR_ROLE_ID = 6;
const DEPARTMENT_HEAD_ROLE_ID = 7;

export default function DepartmentManagementA() {
    const [searchParams] = useSearchParams();
    const highlightedDeptId = searchParams.get('departmentId');
    const highlightedRowRef = useRef(null);

    const [departments, setDepartments] = useState([]);
    const [instructors, setInstructors] = useState([]);
    const [users, setUsers] = useState([]);
    const [faculties, setFaculties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [showAdd, setShowAdd] = useState(false);
    const [newName, setNewName] = useState('');
    const [newBelongedUni, setNewBelongedUni] = useState('');
    const [newFacultyId, setNewFacultyId] = useState('');
    const [newGradeSystem, setNewGradeSystem] = useState(GRADE_SYSTEMS[0]);
    const [newUniversityID, setNewUniversityID] = useState('1');

    const [editingHeadForDeptId, setEditingHeadForDeptId] = useState(null);
    const [selectedNewHeadId, setSelectedNewHeadId] = useState('');
    const [assigningHead, setAssigningHead] = useState(false);

    async function loadAll() {
        try {
            const [deptRes, instrRes, usersRes, facultiesRes] = await Promise.all([
                apiFetch('/api/departments', { method: 'GET' }),
                apiFetch('/api/instructors', { method: 'GET' }),
                apiFetch('/api/users', { method: 'GET' }),
                apiFetch('/api/faculties', { method: 'GET' }),
            ]);
            if (!deptRes.ok) throw new Error(`Status: ${deptRes.status}`);
            if (!instrRes.ok) throw new Error(`Status: ${instrRes.status}`);
            if (!usersRes.ok) throw new Error(`Status: ${usersRes.status}`);
            if (!facultiesRes.ok) throw new Error(`Status: ${facultiesRes.status}`);
            setDepartments(await deptRes.json());
            setInstructors(await instrRes.json());
            setUsers(await usersRes.json());
            setFaculties(await facultiesRes.json());
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAll(); }, []);

    function getInstructorById(id) {
        return instructors.find((i) => i.instructorId === id) || null;
    }

    function getUserByEmail(email) {
        if (!email) return null;
        return users.find((u) => u.universityEmail === email) || null;
    }

    function getFacultyName(facultyId) {
        const faculty = faculties.find((f) => f.facultyId === facultyId);
        return faculty ? faculty.name : '—';
    }

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch('/api/departments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    departmentName: newName.trim(),
                    belongedUni: newBelongedUni.trim(),
                    facultyId: Number(newFacultyId),
                    gradeSystem: newGradeSystem,
                    universityID: Number(newUniversityID),
                    departmentHeadId: null,
                }),
            });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            setNewName('');
            setNewBelongedUni('');
            setNewFacultyId('');
            setShowAdd(false);
            await loadAll();
        } catch (err) {
            alert(`Could not create department: ${err.message}`);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this department?')) return;
        try {
            const res = await apiFetch(`/api/departments/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            await loadAll();
        } catch (err) {
            alert(`Could not delete department: ${err.message}`);
        }
    };

    function startEditingHead(department) {
        setEditingHeadForDeptId(department.departmentId);
        setSelectedNewHeadId('');
    }

    function cancelEditingHead() {
        setEditingHeadForDeptId(null);
        setSelectedNewHeadId('');
    }

    const handleAssignHead = async (department) => {
        if (!selectedNewHeadId) return;
        setAssigningHead(true);

        const newInstructorId = Number(selectedNewHeadId);
        const oldInstructorId = department.departmentHeadId;

        try {
            const deptRes = await apiFetch(`/api/departments/${department.departmentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ departmentHeadId: newInstructorId }),
            });
            if (!deptRes.ok) throw new Error(`Could not update department (Status: ${deptRes.status})`);

            const newInstructor = getInstructorById(newInstructorId);
            const newUser = getUserByEmail(newInstructor?.universityEmail);
            if (newUser) {
                const promoteRes = await apiFetch(`/api/users/${newUser.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ roleID: DEPARTMENT_HEAD_ROLE_ID }),
                });
                if (!promoteRes.ok) {
                    alert(`Department head was updated, but the new head's role could not be promoted (Status: ${promoteRes.status}). Please update their role manually in User Management.`);
                }
            } else {
                alert(`Department head was updated, but no matching user account was found for this instructor — their role was not changed. Please check them manually in User Management.`);
            }

            if (oldInstructorId && oldInstructorId !== newInstructorId) {
                const oldInstructor = getInstructorById(oldInstructorId);
                const oldUser = getUserByEmail(oldInstructor?.universityEmail);
                if (oldUser) {
                    const revertRes = await apiFetch(`/api/users/${oldUser.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ roleID: INSTRUCTOR_ROLE_ID }),
                    });
                    if (!revertRes.ok) {
                        alert(`New head assigned, but the previous head's role could not be reverted (Status: ${revertRes.status}). Please update their role manually in User Management.`);
                    }
                } else {
                    alert(`New head assigned, but no matching user account was found for the previous head — their role was not reverted. Please check them manually in User Management.`);
                }
            }

            cancelEditingHead();
            await loadAll();
        } catch (err) {
            alert(err.message);
        } finally {
            setAssigningHead(false);
        }
    };

    useEffect(() => {
        if (highlightedDeptId && highlightedRowRef.current) {
            highlightedRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [highlightedDeptId, departments]);

    if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load departments: {error}</div>;

    return (
        <div style={{ padding: '24px', flex: 1 }}>
            <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
        .db-row-highlighted { background: #fff3cd; }
      `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Department Management</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? 'Cancel' : '+ Add Department'}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                Departments across the university.
            </p>

            {showAdd && (
                <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                    <input type="text" placeholder="Department name" value={newName} onChange={(e) => setNewName(e.target.value)} className="db-input" required style={{ width: '200px' }} />
                    <input type="text" placeholder="Belonged university" value={newBelongedUni} onChange={(e) => setNewBelongedUni(e.target.value)} className="db-input" required style={{ width: '180px' }} />
                    <select value={newFacultyId} onChange={(e) => setNewFacultyId(e.target.value)} className="db-input" required style={{ width: '180px' }}>
                        <option value="">Select faculty...</option>
                        {faculties.map((f) => (
                            <option key={f.facultyId} value={f.facultyId}>{f.name}</option>
                        ))}
                    </select>
                    <select value={newGradeSystem} onChange={(e) => setNewGradeSystem(e.target.value)} className="db-input">
                        {GRADE_SYSTEMS.map((g) => (
                            <option key={g} value={g}>{g}</option>
                        ))}
                    </select>
                    <input type="number" placeholder="University ID" value={newUniversityID} onChange={(e) => setNewUniversityID(e.target.value)} className="db-input" required style={{ width: '110px' }} />
                    <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>Save</button>
                </form>
            )}

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>Department Name</th>
                            <th>Belonged University</th>
                            <th>Faculty</th>
                            <th>Grade System</th>
                            <th>Department Head</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {departments.map((d) => {
                            const head = getInstructorById(d.departmentHeadId);
                            const isEditingThisRow = editingHeadForDeptId === d.departmentId;
                            const eligibleInstructors = instructors.filter((i) => i.departmentName === d.departmentName);

                            return (
                                <tr
                                    key={d.departmentId}
                                    ref={highlightedDeptId && String(d.departmentId) === highlightedDeptId ? highlightedRowRef : null}
                                    className={highlightedDeptId && String(d.departmentId) === highlightedDeptId ? 'db-row-highlighted' : ''}
                                >
                                    <td>{d.departmentName}</td>
                                    <td>{d.belongedUni}</td>
                                    <td>{getFacultyName(d.facultyId)}</td>
                                    <td>{d.gradeSystem}</td>
                                    <td>
                                        {isEditingThisRow ? (
                                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                                <select value={selectedNewHeadId} onChange={(e) => setSelectedNewHeadId(e.target.value)} className="db-input" style={{ width: '160px' }}>
                                                    <option value="">Select instructor...</option>
                                                    {eligibleInstructors.map((i) => (
                                                        <option key={i.instructorId} value={i.instructorId}>{i.firstName} {i.lastName}</option>
                                                    ))}
                                                </select>
                                                <button className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={assigningHead || !selectedNewHeadId} onClick={() => handleAssignHead(d)}>
                                                    {assigningHead ? 'Saving...' : 'Save'}
                                                </button>
                                                <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} onClick={cancelEditingHead}>
                                                    Cancel
                                                </button>
                                            </div>
                                        ) : (
                                            <span>{head ? `${head.firstName} ${head.lastName}` : 'Unassigned'}</span>
                                        )}
                                    </td>
                                    <td style={{ display: 'flex', gap: '6px' }}>
                                        {!isEditingThisRow && (
                                            <button className="db-btn" style={{ background: '#0275d8', color: '#fff' }} onClick={() => startEditingHead(d)}>
                                                {head ? 'Replace Head' : 'Assign Head'}
                                            </button>
                                        )}
                                        <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(d.departmentId)}>
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {departments.length === 0 && (
                            <tr><td colSpan="6" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No departments.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
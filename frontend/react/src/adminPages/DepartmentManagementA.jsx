import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';

const GRADE_SYSTEMS = ['METUSystem', 'ITUSystem', 'HacettepeSystem'];
const INSTRUCTOR_ROLE_ID = 6;
const DEPARTMENT_HEAD_ROLE_ID = 7;

export default function DepartmentManagementA() {
    const { t } = useLanguage();
    const errorText = useApiError();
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

    // Shown as the raw wire name (as before); the Azerbaijani text is added in the catalog.
    function gradeSystemLabel(value) {
        const key = `departments.gradeSystem.${value}`;
        const label = t(key);
        return label === key ? String(value) : label;
    }

    async function loadAll() {
        try {
            const [deptRes, instrRes, usersRes, facultiesRes] = await Promise.all([
                apiFetch('/api/departments', { method: 'GET' }),
                apiFetch('/api/instructors', { method: 'GET' }),
                apiFetch('/api/users', { method: 'GET' }),
                apiFetch('/api/faculties', { method: 'GET' }),
            ]);
            if (!deptRes.ok) throw new Error(await errorText(deptRes));
            if (!instrRes.ok) throw new Error(await errorText(instrRes));
            if (!usersRes.ok) throw new Error(await errorText(usersRes));
            if (!facultiesRes.ok) throw new Error(await errorText(facultiesRes));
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
            if (!res.ok) throw new Error(await errorText(res));
            setNewName('');
            setNewBelongedUni('');
            setNewFacultyId('');
            setShowAdd(false);
            await loadAll();
        } catch (err) {
            alert(t('departments.createFailed', { reason: err.message }));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm(t('departments.confirmDelete'))) return;
        try {
            const res = await apiFetch(`/api/departments/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(await errorText(res));
            await loadAll();
        } catch (err) {
            alert(t('departments.deleteFailed', { reason: err.message }));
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
            if (!deptRes.ok) throw new Error(t('departments.updateFailed', { reason: await errorText(deptRes) }));

            const newInstructor = getInstructorById(newInstructorId);
            const newUser = getUserByEmail(newInstructor?.universityEmail);
            if (newUser) {
                const promoteRes = await apiFetch(`/api/users/${newUser.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ roleID: DEPARTMENT_HEAD_ROLE_ID }),
                });
                if (!promoteRes.ok) {
                    alert(t('departments.promoteFailed', { reason: await errorText(promoteRes) }));
                }
            } else {
                alert(t('departments.noUserForNewHead'));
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
                        alert(t('departments.revertFailed', { reason: await errorText(revertRes) }));
                    }
                } else {
                    alert(t('departments.noUserForOldHead'));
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

    if (loading) return <div style={{ padding: '24px' }}>{t('common.loading')}</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('departments.loadFailed', { error })}</div>;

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
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>{t('departments.title')}</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? t('common.cancel') : t('departments.addDepartment')}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                {t('departments.subtitle')}
            </p>

            {showAdd && (
                <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                    <input type="text" placeholder={t('departments.namePlaceholder')} value={newName} onChange={(e) => setNewName(e.target.value)} className="db-input" required style={{ width: '200px' }} />
                    <input type="text" placeholder={t('departments.belongedUniPlaceholder')} value={newBelongedUni} onChange={(e) => setNewBelongedUni(e.target.value)} className="db-input" required style={{ width: '180px' }} />
                    <select value={newFacultyId} onChange={(e) => setNewFacultyId(e.target.value)} className="db-input" required style={{ width: '180px' }}>
                        <option value="">{t('departments.selectFaculty')}</option>
                        {faculties.map((f) => (
                            <option key={f.facultyId} value={f.facultyId}>{f.name}</option>
                        ))}
                    </select>
                    <select value={newGradeSystem} onChange={(e) => setNewGradeSystem(e.target.value)} className="db-input">
                        {GRADE_SYSTEMS.map((g) => (
                            <option key={g} value={g}>{gradeSystemLabel(g)}</option>
                        ))}
                    </select>
                    <input type="number" placeholder={t('departments.universityIdPlaceholder')} value={newUniversityID} onChange={(e) => setNewUniversityID(e.target.value)} className="db-input" required style={{ width: '110px' }} />
                    <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>{t('common.save')}</button>
                </form>
            )}

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>{t('departments.nameHeader')}</th>
                            <th>{t('departments.belongedUniHeader')}</th>
                            <th>{t('departments.facultyHeader')}</th>
                            <th>{t('departments.gradeSystemHeader')}</th>
                            <th>{t('departments.headHeader')}</th>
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
                                    <td>{gradeSystemLabel(d.gradeSystem)}</td>
                                    <td>
                                        {isEditingThisRow ? (
                                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                                <select value={selectedNewHeadId} onChange={(e) => setSelectedNewHeadId(e.target.value)} className="db-input" style={{ width: '160px' }}>
                                                    <option value="">{t('departments.selectInstructor')}</option>
                                                    {eligibleInstructors.map((i) => (
                                                        <option key={i.instructorId} value={i.instructorId}>{i.firstName} {i.lastName}</option>
                                                    ))}
                                                </select>
                                                <button className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={assigningHead || !selectedNewHeadId} onClick={() => handleAssignHead(d)}>
                                                    {assigningHead ? t('common.saving') : t('common.save')}
                                                </button>
                                                <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} onClick={cancelEditingHead}>
                                                    {t('common.cancel')}
                                                </button>
                                            </div>
                                        ) : (
                                            <span>{head ? `${head.firstName} ${head.lastName}` : t('common.unassigned')}</span>
                                        )}
                                    </td>
                                    <td style={{ display: 'flex', gap: '6px' }}>
                                        {!isEditingThisRow && (
                                            <button className="db-btn" style={{ background: '#0275d8', color: '#fff' }} onClick={() => startEditingHead(d)}>
                                                {head ? t('departments.replaceHead') : t('departments.assignHead')}
                                            </button>
                                        )}
                                        <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(d.departmentId)}>
                                            {t('common.delete')}
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {departments.length === 0 && (
                            <tr><td colSpan="6" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('departments.empty')}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { enumLabel } from '../i18n/enumLabel';
import { useApiError } from '../i18n/apiError';

const INSTRUCTOR_ROLE_ID = 6;

// "09:00:00" (TimeOnly's JSON shape, same as SectionManagementA.jsx already
// consumes) -> "Mon 09:00-09:50".
function formatMeeting(t, m) {
    return `${enumLabel(t, 'dayShort', m.dayOfWeek)} ${m.startTime.slice(0, 5)}-${m.endTime.slice(0, 5)}`;
}

export default function InstructorManagementA() {
    const { t, fmt } = useLanguage();
    const errorText = useApiError();

    const [instructors, setInstructors] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [people, setPeople] = useState([]);
    const [existingUserPersonIds, setExistingUserPersonIds] = useState(new Set());
    const [existingStudentPersonIds, setExistingStudentPersonIds] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const [showAdd, setShowAdd] = useState(false);
    const [saving, setSaving] = useState(false);
    const [personMode, setPersonMode] = useState('new'); // 'new' | 'existing'

    const [existingPersonId, setExistingPersonId] = useState('');

    const [newFirstName, setNewFirstName] = useState('');
    const [newLastName, setNewLastName] = useState('');
    const [newFatherName, setNewFatherName] = useState('');
    const [newBirthDate, setNewBirthDate] = useState('');
    const [newGender, setNewGender] = useState('');
    const [newPhone, setNewPhone] = useState('');
    const [newPersonalEmail, setNewPersonalEmail] = useState('');
    const [newNationality, setNewNationality] = useState('Azerbaijani');
    const [newCountry, setNewCountry] = useState('Azerbaijan');
    const [newCity, setNewCity] = useState('');
    const [newAddress, setNewAddress] = useState('');

    const [newDepartmentId, setNewDepartmentId] = useState('');
    const [newUniversityEmail, setNewUniversityEmail] = useState('');

    // Edit modal state - InstructorUpdateDto only covers department, so that's
    // the only field this form edits.
    const [editingInstructor, setEditingInstructor] = useState(null);
    const [editDepartmentId, setEditDepartmentId] = useState('');
    const [savingEdit, setSavingEdit] = useState(false);

    // Row-click detail window: the courses this instructor teaches, with hours.
    const [viewInstructor, setViewInstructor] = useState(null);
    const [viewSections, setViewSections] = useState([]);
    const [viewLoading, setViewLoading] = useState(false);
    const [viewError, setViewError] = useState(null);

    async function loadAll() {
        try {
            const [instrRes, deptRes, peopleRes, usersRes, studentsRes] = await Promise.all([
                apiFetch('/api/instructors', { method: 'GET' }),
                apiFetch('/api/departments', { method: 'GET' }),
                apiFetch('/api/people?pageSize=500', { method: 'GET' }),
                apiFetch('/api/users', { method: 'GET' }),
                apiFetch('/api/students', { method: 'GET' }),
            ]);
            if (!instrRes.ok) throw new Error(await errorText(instrRes));
            if (!deptRes.ok) throw new Error(await errorText(deptRes));
            if (!peopleRes.ok) throw new Error(await errorText(peopleRes));
            if (!usersRes.ok) throw new Error(await errorText(usersRes));
            if (!studentsRes.ok) throw new Error(await errorText(studentsRes));
            setInstructors(await instrRes.json());
            setDepartments(await deptRes.json());
            setPeople(await peopleRes.json());
            const usersData = await usersRes.json();
            setExistingUserPersonIds(new Set(usersData.map((u) => u.personID)));
            const studentsData = await studentsRes.json();
            setExistingStudentPersonIds(new Set(studentsData.map((s) => s.personID)));
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAll(); }, []);

    function resetAddForm() {
        setPersonMode('new');
        setExistingPersonId('');
        setNewFirstName('');
        setNewLastName('');
        setNewFatherName('');
        setNewBirthDate('');
        setNewGender('');
        setNewPhone('');
        setNewPersonalEmail('');
        setNewNationality('Azerbaijani');
        setNewCountry('Azerbaijan');
        setNewCity('');
        setNewAddress('');
        setNewDepartmentId('');
        setNewUniversityEmail('');
    }

    const filteredInstructors = instructors.filter((i) =>
        fmt.includes(`${i.firstName} ${i.lastName}`, searchQuery)
    );

    const handleAdd = async (e) => {
        e.preventDefault();
        setSaving(true);

        let personId = null;
        let instructorId = null;
        let personWasCreatedHere = false;

        try {
            if (personMode === 'existing') {
                personId = Number(existingPersonId);
            } else {
                // Step 1: create the Person record
                const personRes = await apiFetch('/api/people', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        firstName: newFirstName.trim(),
                        lastName: newLastName.trim(),
                        fatherName: newFatherName.trim(),
                        birthDate: newBirthDate,
                        phone: newPhone.trim() || null,
                        gender: newGender,
                        personalEmail: newPersonalEmail.trim() || null,
                        nationality: newNationality.trim() || null,
                        country: newCountry.trim() || null,
                        city: newCity.trim() || null,
                        address: newAddress.trim() || null,
                    }),
                });
                if (!personRes.ok) throw new Error(t('instructors.personCreateFailed', { reason: await errorText(personRes) }));
                const personData = await personRes.json();
                personId = personData.personId;
                personWasCreatedHere = true;
            }

            // Step 2: create the Instructor record for that Person
            try {
                const instrRes = await apiFetch('/api/instructors', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        personId: personId,
                        departmentId: Number(newDepartmentId),
                    }),
                });
                if (!instrRes.ok) throw new Error(await errorText(instrRes));
                const instrData = await instrRes.json();
                instructorId = instrData.instructorId;
            } catch (instrErr) {
                if (personWasCreatedHere) await rollbackPerson(personId);
                throw new Error(t(personWasCreatedHere ? 'instructors.recordFailedRolledBack' : 'instructors.recordFailed', { reason: instrErr.message }));
            }

            // Step 3: create the User record with Instructor role
            try {
                const userRes = await apiFetch('/api/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        personID: personId,
                        roleID: INSTRUCTOR_ROLE_ID,
                        universityEmail: newUniversityEmail.trim(),
                    }),
                });
                if (!userRes.ok) throw new Error(await errorText(userRes));
                const userData = await userRes.json();

                alert(
                    t('instructors.createdAlert', { username: String(userData.username), password: String(userData.temporaryPassword) })
                );
            } catch (userErr) {
                await rollbackInstructor(instructorId);
                if (personWasCreatedHere) await rollbackPerson(personId);
                throw new Error(t(personWasCreatedHere ? 'instructors.accountFailedRolledBack' : 'instructors.accountFailedUntouched', { reason: userErr.message }));
            }

            resetAddForm();
            setShowAdd(false);
            await loadAll();
        } catch (err) {
            alert(err.message);
        } finally {
            setSaving(false);
        }
    };

    async function rollbackInstructor(id) {
        if (!id) return;
        try {
            const res = await apiFetch(`/api/instructors/${id}`, { method: 'DELETE' });
            if (!res.ok) console.error(`Rollback warning: failed to delete orphaned instructor ${id} (Status: ${res.status})`);
        } catch (err) {
            console.error(`Rollback warning: failed to delete orphaned instructor ${id}`, err);
        }
    }

    async function rollbackPerson(id) {
        if (!id) return;
        try {
            const res = await apiFetch(`/api/people/${id}`, { method: 'DELETE' });
            if (!res.ok) console.error(`Rollback warning: failed to delete orphaned person ${id} (Status: ${res.status})`);
        } catch (err) {
            console.error(`Rollback warning: failed to delete orphaned person ${id}`, err);
        }
    }

    const handleDelete = async (id) => {
        if (!window.confirm(t('instructors.confirmDelete'))) return;
        try {
            const res = await apiFetch(`/api/instructors/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(await errorText(res));
            await loadAll();
        } catch (err) {
            alert(t('instructors.deleteFailed', { reason: err.message }));
        }
    };

    const openEdit = (instructor) => {
        const dept = departments.find((d) => d.departmentName === instructor.departmentName);
        setEditingInstructor(instructor);
        setEditDepartmentId(dept ? String(dept.departmentId) : '');
    };

    const handleEditSave = async (e) => {
        e.preventDefault();
        setSavingEdit(true);
        try {
            const res = await apiFetch(`/api/instructors/${editingInstructor.instructorId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    departmentId: Number(editDepartmentId),
                }),
            });
            if (!res.ok) {
                throw new Error(await errorText(res));
            }
            setEditingInstructor(null);
            await loadAll();
        } catch (err) {
            alert(t('instructors.saveFailed', { reason: err.message }));
        } finally {
            setSavingEdit(false);
        }
    };

    // Row click (anywhere except the Edit/Delete buttons) opens the "what does
    // this instructor teach" detail window, fetched from the new
    // GET /api/instructors/{id}/sections endpoint.
    const openView = async (instructor) => {
        setViewInstructor(instructor);
        setViewSections([]);
        setViewError(null);
        setViewLoading(true);
        try {
            const res = await apiFetch(`/api/instructors/${instructor.instructorId}/sections`, { method: 'GET' });
            if (!res.ok) throw new Error(await errorText(res));
            setViewSections(await res.json());
        } catch (err) {
            setViewError(err.message);
        } finally {
            setViewLoading(false);
        }
    };

    if (loading) return <div style={{ padding: '24px' }}>{t('common.loading')}</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('instructors.loadFailed', { reason: error })}</div>;

    return (
        <div style={{ padding: '24px', flex: 1 }}>
            <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
        .mode-tab { padding: 6px 14px; border: 1px solid #ced4da; background: #fff; cursor: pointer; font-size: 0.82rem; border-radius: 4px; }
        .mode-tab.active { background: #645067; color: #fff; border-color: #645067; }
        .db-row-clickable { cursor: pointer; }
        .db-row-clickable:hover { background: #f6f2f8; }
      `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>{t('instructors.title')}</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? t('common.cancel') : t('instructors.add')}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                {t('instructors.subtitle')}
            </p>

            {showAdd && (
                <form
                    onSubmit={handleAdd}
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '10px',
                        marginBottom: '16px',
                        padding: '16px',
                        background: '#fff',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                    }}
                >
                    <div style={{ width: '100%', display: 'flex', gap: '8px', marginBottom: '4px' }}>
                        <button type="button" className={`mode-tab ${personMode === 'new' ? 'active' : ''}`} onClick={() => setPersonMode('new')}>
                            {t('instructors.newPerson')}
                        </button>
                        <button type="button" className={`mode-tab ${personMode === 'existing' ? 'active' : ''}`} onClick={() => setPersonMode('existing')}>
                            {t('instructors.existingPerson')}
                        </button>
                    </div>

                    {personMode === 'existing' ? (
                        <select value={existingPersonId} onChange={(e) => setExistingPersonId(e.target.value)} className="db-input" required style={{ flex: 1, minWidth: '200px' }}>
                            <option value="">{t('instructors.selectPerson')}</option>
                            {people
                                .filter((p) => !existingUserPersonIds.has(p.personId) && !existingStudentPersonIds.has(p.personId))
                                .map((p) => (
                                    <option key={p.personId} value={p.personId}>{p.firstName} {p.lastName}</option>
                                ))}
                        </select>
                    ) : (
                        <>
                            <p style={{ width: '100%', margin: '0 0 4px', fontSize: '0.8rem', color: '#6c757d' }}>
                                {t('instructors.createsAll')}
                            </p>

                            <input type="text" placeholder={t('common.firstName')} value={newFirstName} onChange={(e) => setNewFirstName(e.target.value)} className="db-input" required minLength={3} maxLength={20} style={{ width: '150px' }} />
                            <input type="text" placeholder={t('common.lastName')} value={newLastName} onChange={(e) => setNewLastName(e.target.value)} className="db-input" required minLength={3} maxLength={20} style={{ width: '150px' }} />
                            <input type="text" placeholder={t('instructors.fatherName')} value={newFatherName} onChange={(e) => setNewFatherName(e.target.value)} className="db-input" required minLength={3} maxLength={20} style={{ width: '150px' }} />

                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#495057' }}>
                                {t('instructors.birthDate')}
                                <input type="date" value={newBirthDate} onChange={(e) => setNewBirthDate(e.target.value)} className="db-input" required />
                            </label>

                            <select value={newGender} onChange={(e) => setNewGender(e.target.value)} className="db-input" required>
                                <option value="" disabled>{t('instructors.selectGender')}</option>
                                <option value="Male">{enumLabel(t, 'gender', 'Male')}</option>
                                <option value="Female">{enumLabel(t, 'gender', 'Female')}</option>
                            </select>

                            <input type="text" placeholder={t('instructors.phoneOptional')} value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="db-input" style={{ width: '150px' }} />
                            <input type="email" placeholder={t('instructors.personalEmailOptional')} value={newPersonalEmail} onChange={(e) => setNewPersonalEmail(e.target.value)} className="db-input" style={{ width: '200px' }} />
                            <input type="text" placeholder={t('instructors.nationalityOptional')} value={newNationality} onChange={(e) => setNewNationality(e.target.value)} className="db-input" style={{ width: '150px' }} />
                            <input type="text" placeholder={t('instructors.countryOptional')} value={newCountry} onChange={(e) => setNewCountry(e.target.value)} className="db-input" style={{ width: '130px' }} />
                            <input type="text" placeholder={t('instructors.cityOptional')} value={newCity} onChange={(e) => setNewCity(e.target.value)} className="db-input" style={{ width: '130px' }} />
                            <input type="text" placeholder={t('instructors.addressOptional')} value={newAddress} onChange={(e) => setNewAddress(e.target.value)} className="db-input" style={{ width: '220px' }} />
                        </>
                    )}

                    <select value={newDepartmentId} onChange={(e) => setNewDepartmentId(e.target.value)} className="db-input" required style={{ width: '200px' }}>
                        <option value="">{t('instructors.selectDepartment')}</option>
                        {departments.map((d) => (
                            <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>
                        ))}
                    </select>

                    <input type="email" placeholder={t('instructors.universityEmail')} value={newUniversityEmail} onChange={(e) => setNewUniversityEmail(e.target.value)} className="db-input" required style={{ width: '220px' }} />

                    <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={saving}>
                        {saving ? t('common.creating') : t('instructors.create')}
                    </button>
                </form>
            )}

            <input
                type="text"
                placeholder={t('instructors.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="db-input"
                style={{ width: '280px', marginBottom: '16px' }}
            />

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>{t('common.name')}</th>
                            <th>{t('instructors.department')}</th>
                            <th>{t('common.email')}</th>
                            <th>{t('common.phone')}</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredInstructors.map((i) => (
                            <tr key={i.instructorId} className="db-row-clickable" onClick={() => openView(i)}>
                                <td>{i.firstName} {i.lastName}</td>
                                <td>{i.departmentName}</td>
                                <td>{i.universityEmail || '—'}</td>
                                <td>{i.phone || '—'}</td>
                                <td style={{ whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                                    <button className="db-btn" style={{ background: '#3b7ddd', color: '#fff', marginRight: '6px' }} onClick={() => openEdit(i)}>
                                        {t('common.edit')}
                                    </button>
                                    <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(i.instructorId)}>
                                        {t('common.delete')}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredInstructors.length === 0 && (
                            <tr>
                                <td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('instructors.empty')}</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {editingInstructor && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <form onSubmit={handleEditSave} style={{ background: '#fff', padding: '20px', borderRadius: '6px', width: '360px' }}>
                        <h3 style={{ marginTop: 0 }}>
                            {t('instructors.editTitle', { name: `${editingInstructor.firstName} ${editingInstructor.lastName}` })}
                        </h3>
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>{t('instructors.department')}</label>
                            <select
                                value={editDepartmentId}
                                onChange={(e) => setEditDepartmentId(e.target.value)}
                                className="db-input"
                                style={{ width: '100%', boxSizing: 'border-box' }}
                                required
                            >
                                <option value="">{t('instructors.selectDepartment')}</option>
                                {departments.map((d) => (
                                    <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>
                                ))}
                            </select>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button type="button" className="db-btn" onClick={() => setEditingInstructor(null)}>{t('common.cancel')}</button>
                            <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={savingEdit}>
                                {savingEdit ? t('common.saving') : t('instructors.saveChanges')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {viewInstructor && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', width: '460px', maxHeight: '80vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                            <div>
                                <h3 style={{ margin: 0 }}>{viewInstructor.firstName} {viewInstructor.lastName}</h3>
                                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#6c757d' }}>{viewInstructor.departmentName}</p>
                            </div>
                            <button
                                onClick={() => setViewInstructor(null)}
                                style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#6c757d', lineHeight: 1 }}
                            >
                                ×
                            </button>
                        </div>

                        <div style={{ borderTop: '1px solid #e9ecef', marginTop: '14px', paddingTop: '14px' }}>
                            <h4 style={{ margin: '0 0 10px', fontSize: '0.85rem', color: '#495057', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                                {t('instructors.coursesTaught')}
                            </h4>

                            {viewLoading && <p style={{ color: '#6c757d', fontSize: '0.85rem' }}>{t('common.loading')}</p>}
                            {viewError && <p style={{ color: '#d9534f', fontSize: '0.85rem' }}>{t('instructors.loadCoursesFailed', { reason: viewError })}</p>}

                            {!viewLoading && !viewError && viewSections.length === 0 && (
                                <p style={{ color: '#6c757d', fontSize: '0.85rem' }}>{t('instructors.notAssigned')}</p>
                            )}

                            {!viewLoading && !viewError && viewSections.map((s) => (
                                <div
                                    key={s.sectionId}
                                    style={{
                                        border: '1px solid #e9ecef',
                                        borderRadius: '6px',
                                        padding: '10px 12px',
                                        marginBottom: '8px',
                                        background: '#f8f9fa',
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                        <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#212529' }}>
                                            {s.courseCode} — {s.courseName}
                                        </span>
                                        <span style={{ fontSize: '0.75rem', color: '#6c757d' }}>{s.semesterName}</span>
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: '#6c757d', marginTop: '2px' }}>
                                        {t('instructors.sectionEnrolled', { code: s.sectionCode ?? '', enrolled: s.enrolledStudentCount ?? '', capacity: s.capacity ?? '' })}
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#3c3140', marginTop: '4px' }}>
                                        {s.meetings.length === 0
                                            ? <span style={{ color: '#adb5bd' }}>{t('instructors.noHours')}</span>
                                            : s.meetings.map((m) => formatMeeting(t, m)).join(', ')}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

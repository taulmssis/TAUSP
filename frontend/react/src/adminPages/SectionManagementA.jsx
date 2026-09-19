import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { enumLabel } from '../i18n/enumLabel';
import { useApiError } from '../i18n/apiError';

const ROLES = ['Instructor', 'TeachingAssistant'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Display label for a SectionRole wire value (page-local keys: the original UI showed the
// raw value, e.g. "TeachingAssistant"). Unknown values fall back to the raw value.
function roleLabel(t, role) {
    if (role == null || role === '') return '';
    const key = `sections.role.${role}`;
    const label = t(key);
    return label === key ? String(role) : label;
}

function MeetingRow({ meeting, onChange, onRemove }) {
    const { t } = useLanguage();
    return (
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
            <select
                className="db-input"
                value={meeting.dayOfWeek}
                onChange={(e) => onChange({ ...meeting, dayOfWeek: e.target.value })}
                style={{ width: '130px' }}
            >
                {DAYS.map((d) => <option key={d} value={d}>{enumLabel(t, 'day', d)}</option>)}
            </select>
            <input
                type="time"
                className="db-input"
                value={meeting.startTime}
                onChange={(e) => onChange({ ...meeting, startTime: e.target.value })}
                required
            />
            <span style={{ color: '#6c757d' }}>{t('sections.meetingTo')}</span>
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
                title={t('sections.removeMeeting')}
                style={{ background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
            >
                ×
            </button>
        </div>
    );
}

function MeetingsEditor({ meetings, setMeetings }) {
    const { t } = useLanguage();
    const addRow = () =>
        setMeetings([...meetings, { dayOfWeek: 'Monday', startTime: '09:00', endTime: '09:50' }]);

    const updateRow = (index, next) =>
        setMeetings(meetings.map((m, i) => (i === index ? next : m)));

    const removeRow = (index) =>
        setMeetings(meetings.filter((_, i) => i !== index));

    return (
        <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#495057' }}>
                {t('sections.meetingHours')}
            </label>
            {meetings.length === 0 && (
                <p style={{ fontSize: '0.8rem', color: '#6c757d', margin: '0 0 8px' }}>
                    {t('sections.noMeetings')}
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
                {t('sections.addMeeting')}
            </button>
        </div>
    );
}

function formatMeetingsForDisplay(meetings, t) {
    if (!meetings || meetings.length === 0) return <span style={{ color: '#adb5bd' }}>{t('sections.noHours')}</span>;
    return meetings
        .map((m) => {
            const short = enumLabel(t, 'dayShort', m.dayOfWeek);
            const day = short === m.dayOfWeek ? m.dayOfWeek.slice(0, 3) : short;
            return `${day} ${m.startTime.slice(0, 5)}-${m.endTime.slice(0, 5)}`;
        })
        .join(', ');
}

export default function SectionManagementA() {
    const { t } = useLanguage();
    const errorText = useApiError();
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
            if (!secRes.ok) throw new Error(await errorText(secRes));
            if (!courseRes.ok) throw new Error(await errorText(courseRes));
            if (!semRes.ok) throw new Error(await errorText(semRes));
            if (!peopleRes.ok) throw new Error(await errorText(peopleRes));
            if (!usersRes.ok) throw new Error(await errorText(usersRes));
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
                throw new Error(await errorText(res));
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
            alert(t('sections.createFailed', { reason: err.message }));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm(t('sections.confirmDelete'))) return;
        try {
            const res = await apiFetch(`/api/sections/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(await errorText(res));
            await loadAll();
        } catch (err) {
            alert(t('sections.deleteFailed', { reason: err.message }));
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
                throw new Error(await errorText(res));
            }
            setEditingSection(null);
            await loadAll();
        } catch (err) {
            alert(t('sections.saveFailed', { reason: err.message }));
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
            if (!res.ok) throw new Error(await errorText(res));
            setAddStaffFor(null);
            setStaffPersonId('');
            await loadAll();
        } catch (err) {
            alert(t('sections.addStaffFailed', { reason: err.message }));
        }
    };

    const handleRemoveStaff = async (sectionId, personId) => {
        try {
            const res = await apiFetch(`/api/sections/${sectionId}/staff/${personId}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(await errorText(res));
            await loadAll();
        } catch (err) {
            alert(t('sections.removeStaffFailed', { reason: err.message }));
        }
    };

    useEffect(() => {
        if (highlightedSectionId && highlightedRowRef.current) {
            highlightedRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [highlightedSectionId, sections]);

    if (loading) return <div style={{ padding: '24px' }}>{t('common.loading')}</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('sections.loadFailed', { reason: error })}</div>;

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
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>{t('sections.title')}</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? t('common.cancel') : t('sections.addSection')}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                {t('sections.subtitle')}
            </p>

            {showAdd && (
                <form onSubmit={handleAdd} style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', padding: '16px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
                        <input type="text" placeholder={t('sections.sectionCode')} value={newSectionCode} onChange={(e) => setNewSectionCode(e.target.value)} className="db-input" required style={{ width: '120px' }} />
                        <select value={newCourseId} onChange={(e) => setNewCourseId(e.target.value)} className="db-input" required>
                            <option value="">{t('sections.selectCourse')}</option>
                            {courses.map((c) => (
                                <option key={c.id} value={c.id}>{c.courseCode} — {c.courseName}</option>
                            ))}
                        </select>
                        <select value={newSemesterId} onChange={(e) => setNewSemesterId(e.target.value)} className="db-input" required>
                            <option value="">{t('sections.selectSemester')}</option>
                            {semesters.map((s) => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                        <input type="number" placeholder={t('sections.capacity')} value={newCapacity} onChange={(e) => setNewCapacity(e.target.value)} className="db-input" required style={{ width: '100px' }} />
                        <select
                            value={newStaffRole}
                            onChange={(e) => { setNewStaffRole(e.target.value); setNewStaffPersonId(''); }}
                            className="db-input"
                        >
                            {ROLES.map((r) => <option key={r} value={r}>{roleLabel(t, r)}</option>)}
                        </select>
                        <PersonSearchSelect people={getEligiblePeople(newStaffRole)} value={newStaffPersonId} onChange={setNewStaffPersonId} role={newStaffRole} />
                    </div>

                    <div style={{ borderTop: '1px solid #e9ecef', paddingTop: '12px', marginBottom: '14px' }}>
                        <MeetingsEditor meetings={newMeetings} setMeetings={setNewMeetings} />
                    </div>

                    <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>{t('common.save')}</button>
                </form>
            )}

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>{t('sections.col.course')}</th>
                            <th>{t('sections.col.section')}</th>
                            <th>{t('sections.col.semester')}</th>
                            <th>{t('sections.capacity')}</th>
                            <th>{t('sections.meetingHours')}</th>
                            <th>{t('sections.col.staff')}</th>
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
                                    {formatMeetingsForDisplay(s.meetings, t)}
                                </td>
                                <td>
                                    {s.staff.map((st) => (
                                        <span key={st.personId} className="staff-pill">
                                            {t('sections.staffPill', { first: st.firstName, last: st.lastName, role: roleLabel(t, st.role) })}
                                            <button onClick={() => handleRemoveStaff(s.id, st.personId)} style={{ background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                                        </span>
                                    ))}
                                    <button className="db-btn" style={{ background: '#7b2cbf', color: '#fff' }} onClick={() => setAddStaffFor(s.id)}>{t('sections.addStaffButton')}</button>
                                </td>
                                <td style={{ whiteSpace: 'nowrap' }}>
                                    <button className="db-btn" style={{ background: '#3b7ddd', color: '#fff', marginRight: '6px' }} onClick={() => openEdit(s)}>
                                        {t('common.edit')}
                                    </button>
                                    <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(s.id)}>
                                        {t('common.delete')}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {sections.length === 0 && (
                            <tr><td colSpan="7" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('sections.noSections')}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {addStaffFor && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <form onSubmit={handleAddStaff} style={{ background: '#fff', padding: '20px', borderRadius: '6px', width: '360px' }}>
                        <h3 style={{ marginTop: 0 }}>{t('sections.addStaffTitle')}</h3>
                        <select
                            value={staffRole}
                            onChange={(e) => { setStaffRole(e.target.value); setStaffPersonId(''); }}
                            className="db-input"
                            style={{ width: '100%', marginBottom: '10px' }}
                        >
                            {ROLES.map((r) => <option key={r} value={r}>{roleLabel(t, r)}</option>)}
                        </select>
                        <div style={{ marginBottom: '16px' }}>
                            <PersonSearchSelect people={getEligiblePeople(staffRole)} value={staffPersonId} onChange={setStaffPersonId} role={staffRole} width="100%" />
                        </div>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button type="button" className="db-btn" onClick={() => setAddStaffFor(null)}>{t('common.cancel')}</button>
                            <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>{t('common.add')}</button>
                        </div>
                    </form>
                </div>
            )}

            {editingSection && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <form onSubmit={handleEditSave} style={{ background: '#fff', padding: '20px', borderRadius: '6px', width: '420px', maxHeight: '85vh', overflowY: 'auto' }}>
                        <h3 style={{ marginTop: 0 }}>
                            {t('sections.editTitle', { courseName: editingSection.courseName })}
                        </h3>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>{t('sections.sectionCode')}</label>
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
                                <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>{t('sections.capacity')}</label>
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
                            <button type="button" className="db-btn" onClick={() => setEditingSection(null)}>{t('common.cancel')}</button>
                            <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={savingEdit}>
                                {savingEdit ? t('common.saving') : t('sections.saveChanges')}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

function PersonSearchSelect({ people, value, onChange, role, width = '220px' }) {
    const { t, fmt } = useLanguage();
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);

    const selectedPerson = people.find((p) => String(p.personId) === String(value));
    const placeholder = role === 'Instructor' ? t('sections.selectInstructor') : t('sections.selectStudent');

    const sortedPeople = [...people].sort((a, b) => {
        const lastCompare = fmt.compare(a.lastName, b.lastName);
        if (lastCompare !== 0) return lastCompare;
        return fmt.compare(a.firstName, b.firstName);
    });

    const filtered = sortedPeople.filter((p) =>
        fmt.includes(`${p.firstName} ${p.lastName}`, query)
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
                        <div style={{ padding: '8px 12px', color: '#6c757d', fontSize: '0.82rem' }}>{t('sections.noMatches')}</div>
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
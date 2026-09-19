import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';

export default function CourseManagementA() {
    const { t, fmt } = useLanguage();
    const errorText = useApiError();
    const [searchParams] = useSearchParams();
    const highlightedCourseId = searchParams.get('courseId');
    const highlightedRowRef = useRef(null);

    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const [showAdd, setShowAdd] = useState(false);
    const [newCode, setNewCode] = useState('');
    const [newName, setNewName] = useState('');
    const [newCredits, setNewCredits] = useState('');
    const [newEcts, setNewEcts] = useState('');
    const [newDepartmentId, setNewDepartmentId] = useState('');

    // Edit modal state - prefilled from the course being edited. CourseUpdateDto
    // only covers name/code/credits (not department), so that's all this form edits.
    const [editingCourse, setEditingCourse] = useState(null);
    const [editCode, setEditCode] = useState('');
    const [editName, setEditName] = useState('');
    const [editCredits, setEditCredits] = useState('');
    const [editEcts, setEditEcts] = useState('');
    const [savingEdit, setSavingEdit] = useState(false);

    async function loadAll() {
        try {
            const [courseRes, deptRes] = await Promise.all([
                apiFetch('/api/courses', { method: 'GET' }),
                apiFetch('/api/departments', { method: 'GET' }),
            ]);
            if (!courseRes.ok) throw new Error(await errorText(courseRes));
            if (!deptRes.ok) throw new Error(await errorText(deptRes));
            setCourses(await courseRes.json());
            setDepartments(await deptRes.json());
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAll(); }, []);

    const filteredCourses = courses.filter(
        (c) =>
            fmt.includes(c.courseCode, searchQuery) ||
            fmt.includes(c.courseName, searchQuery)
    );

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch('/api/courses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    courseName: newName.trim(),
                    courseCode: newCode.trim(),
                    departmentID: Number(newDepartmentId),
                    tauCredits: Number(newCredits),
                    ectsCredits: Number(newEcts),
                }),
            });
            if (!res.ok) throw new Error(await errorText(res));
            setNewCode('');
            setNewName('');
            setNewCredits('');
            setNewEcts('');
            setNewDepartmentId('');
            setShowAdd(false);
            await loadAll();
        } catch (err) {
            alert(t('courses.createFailed', { reason: err.message }));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm(t('courses.confirmDelete'))) return;
        try {
            const res = await apiFetch(`/api/courses/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(await errorText(res));
            await loadAll();
        } catch (err) {
            alert(t('courses.deleteFailed', { reason: err.message }));
        }
    };

    const openEdit = (course) => {
        setEditingCourse(course);
        setEditCode(course.courseCode);
        setEditName(course.courseName);
        setEditCredits(String(course.tauCredits));
        setEditEcts(String(course.ectsCredits));
    };

    const handleEditSave = async (e) => {
        e.preventDefault();
        setSavingEdit(true);
        try {
            const res = await apiFetch(`/api/courses/${editingCourse.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    courseName: editName.trim(),
                    courseCode: editCode.trim(),
                    tauCredits: Number(editCredits),
                    ectsCredits: Number(editEcts),
                }),
            });
            if (!res.ok) {
                throw new Error(await errorText(res));
            }
            setEditingCourse(null);
            await loadAll();
        } catch (err) {
            alert(t('courses.saveFailed', { reason: err.message }));
        } finally {
            setSavingEdit(false);
        }
    };

    useEffect(() => {
        if (highlightedCourseId && highlightedRowRef.current) {
            highlightedRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [highlightedCourseId, courses]);

    if (loading) return <div style={{ padding: '24px' }}>{t('common.loading')}</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('courses.loadFailed', { reason: error })}</div>;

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
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>{t('courses.title')}</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? t('common.cancel') : t('courses.addCourse')}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                {t('courses.subtitle')}
            </p>

            {showAdd && (
                <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                    <input type="text" placeholder={t('courses.codePlaceholder')} value={newCode} onChange={(e) => setNewCode(e.target.value)} className="db-input" required style={{ width: '120px' }} />
                    <input type="text" placeholder={t('courses.namePlaceholder')} value={newName} onChange={(e) => setNewName(e.target.value)} className="db-input" required style={{ flex: 1, minWidth: '200px' }} />
                    <select value={newDepartmentId} onChange={(e) => setNewDepartmentId(e.target.value)} className="db-input" required>
                        <option value="">{t('courses.selectDepartment')}</option>
                        {departments.map((d) => (
                            <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>
                        ))}
                    </select>
                    <input type="number" step="0.01" placeholder={t('courses.tauCredits')} value={newCredits} onChange={(e) => setNewCredits(e.target.value)} className="db-input" style={{ width: '110px' }} />
                    <input type="number" step="0.01" placeholder={t('courses.ectsCredits')} value={newEcts} onChange={(e) => setNewEcts(e.target.value)} className="db-input" style={{ width: '110px' }} />
                    <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>{t('common.save')}</button>
                </form>
            )}

            <input
                type="text"
                placeholder={t('courses.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="db-input"
                style={{ width: '280px', marginBottom: '16px' }}
            />

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>{t('courses.col.code')}</th>
                            <th>{t('courses.col.name')}</th>
                            <th>{t('courses.col.credits')}</th>
                            <th>{t('courses.col.department')}</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredCourses.map((c) => (
                            <tr
                                key={c.id}
                                ref={highlightedCourseId && String(c.id) === highlightedCourseId ? highlightedRowRef : null}
                                className={highlightedCourseId && String(c.id) === highlightedCourseId ? 'db-row-highlighted' : ''}
                            >
                                <td>{c.courseCode}</td>
                                <td>{c.courseName}</td>
                                <td>{t('courses.creditsValue', { tau: fmt.number(c.tauCredits, { maximumFractionDigits: 20 }), ects: fmt.number(c.ectsCredits, { maximumFractionDigits: 20 }) })}</td>
                                <td>{c.departmentName}</td>
                                <td style={{ whiteSpace: 'nowrap' }}>
                                    <button className="db-btn" style={{ background: '#3b7ddd', color: '#fff', marginRight: '6px' }} onClick={() => openEdit(c)}>
                                        {t('common.edit')}
                                    </button>
                                    <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(c.id)}>
                                        {t('common.delete')}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredCourses.length === 0 && (
                            <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('courses.noMatch')}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {editingCourse && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <form onSubmit={handleEditSave} style={{ background: '#fff', padding: '20px', borderRadius: '6px', width: '380px' }}>
                        <h3 style={{ marginTop: 0 }}>{t('courses.editTitle')}</h3>
                        <div style={{ marginBottom: '12px' }}>
                            <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>{t('courses.codePlaceholder')}</label>
                            <input
                                type="text"
                                className="db-input"
                                value={editCode}
                                onChange={(e) => setEditCode(e.target.value)}
                                style={{ width: '100%', boxSizing: 'border-box' }}
                                required
                            />
                        </div>
                        <div style={{ marginBottom: '12px' }}>
                            <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>{t('courses.namePlaceholder')}</label>
                            <input
                                type="text"
                                className="db-input"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                style={{ width: '100%', boxSizing: 'border-box' }}
                                required
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>{t('courses.tauCredits')}</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    className="db-input"
                                    value={editCredits}
                                    onChange={(e) => setEditCredits(e.target.value)}
                                    style={{ width: '100%', boxSizing: 'border-box' }}
                                    required
                                />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>{t('courses.ectsCredits')}</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    className="db-input"
                                    value={editEcts}
                                    onChange={(e) => setEditEcts(e.target.value)}
                                    style={{ width: '100%', boxSizing: 'border-box' }}
                                    required
                                />
                            </div>
                        </div>
                        <p style={{ fontSize: '0.78rem', color: '#6c757d', margin: '0 0 16px' }}>
                            {t('courses.departmentNote')}
                        </p>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button type="button" className="db-btn" onClick={() => setEditingCourse(null)}>{t('common.cancel')}</button>
                            <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={savingEdit}>
                                {savingEdit ? t('common.saving') : t('courses.saveChanges')}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
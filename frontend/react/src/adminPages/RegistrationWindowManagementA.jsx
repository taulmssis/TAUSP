import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';

function toLocalInputValue(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIsoOrNull(localValue) {
    if (!localValue) return null;
    const d = new Date(localValue);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export default function RegistrationWindowManagementA() {
    const { t, fmt } = useLanguage();
    const errorText = useApiError();
    const [semesters, setSemesters] = useState([]);
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [selectedSemesterId, setSelectedSemesterId] = useState(null);
    const [semesterForm, setSemesterForm] = useState({ open: '', close: '' });
    const [savingSemester, setSavingSemester] = useState(false);

    const [sectionForms, setSectionForms] = useState({});
    const [savingSectionId, setSavingSectionId] = useState(null);

    async function loadAll() {
        setLoading(true);
        setError(null);
        try {
            const [semRes, secRes] = await Promise.all([
                apiFetch('/api/semesters', { method: 'GET' }),
                apiFetch('/api/sections', { method: 'GET' }),
            ]);
            if (!semRes.ok) throw new Error(await errorText(semRes));
            if (!secRes.ok) throw new Error(await errorText(secRes));

            const semData = await semRes.json();
            const secData = await secRes.json();
            setSemesters(semData);
            setSections(secData);

            setSelectedSemesterId((prev) => {
                if (prev && semData.some((s) => s.id === prev)) return prev;
                const active = semData.find((s) => s.isActive);
                return active ? active.id : (semData[0]?.id ?? null);
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAll(); }, []);

    const selectedSemester = useMemo(
        () => semesters.find((s) => s.id === selectedSemesterId) || null,
        [semesters, selectedSemesterId]
    );

    useEffect(() => {
        if (selectedSemester) {
            setSemesterForm({
                open: toLocalInputValue(selectedSemester.registrationOpenDate),
                close: toLocalInputValue(selectedSemester.registrationCloseDate),
            });
        }
    }, [selectedSemester]);

    const sectionsInSemester = useMemo(
        () => sections
            .filter((s) => s.semesterID === selectedSemesterId)
            .slice()
            .sort((a, b) => fmt.compare(`${a.courseName} ${a.sectionCode}`, `${b.courseName} ${b.sectionCode}`)),
        [sections, selectedSemesterId, fmt]
    );

    const handleSaveSemesterWindow = async (e) => {
        e.preventDefault();
        if (!selectedSemester) return;
        setSavingSemester(true);
        try {
            const res = await apiFetch(`/api/semesters/${selectedSemester.id}/registration-window`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    registrationOpenDate: toIsoOrNull(semesterForm.open),
                    registrationCloseDate: toIsoOrNull(semesterForm.close),
                }),
            });
            if (!res.ok) {
                throw new Error(await errorText(res));
            }
            const updated = await res.json();
            setSemesters((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        } catch (err) {
            alert(t('registrationWindow.updateSemesterFailed', { reason: err.message }));
        } finally {
            setSavingSemester(false);
        }
    };

    function fieldValue(section, field) {
        const draft = sectionForms[section.id];
        if (draft && field in draft) return draft[field];
        return field === 'open'
            ? toLocalInputValue(section.registrationOpenDate)
            : toLocalInputValue(section.registrationCloseDate);
    }

    function setFieldValue(sectionId, field, value) {
        setSectionForms((prev) => ({ ...prev, [sectionId]: { ...prev[sectionId], [field]: value } }));
    }

    function clearSectionOverride(sectionId) {
        setSectionForms((prev) => ({ ...prev, [sectionId]: { open: '', close: '' } }));
    }

    async function handleSaveSection(section) {
        setSavingSectionId(section.id);
        try {
            const res = await apiFetch(`/api/sections/${section.id}/registration-window`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    registrationOpenDate: toIsoOrNull(fieldValue(section, 'open')),
                    registrationCloseDate: toIsoOrNull(fieldValue(section, 'close')),
                }),
            });
            if (!res.ok) {
                throw new Error(await errorText(res));
            }
            const updated = await res.json();
            setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
            setSectionForms((prev) => {
                const next = { ...prev };
                delete next[section.id];
                return next;
            });
        } catch (err) {
            alert(t('registrationWindow.updateSectionFailed', { reason: err.message }));
        } finally {
            setSavingSectionId(null);
        }
    }

    if (loading) return <div style={{ padding: '24px' }}>{t('common.loading')}</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('registrationWindow.loadFailed', { reason: error })}</div>;

    return (
        <div style={{ padding: '24px', flex: 1 }}>
            <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.85rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
        .rw-inherit-note { font-size: 0.72rem; color: #adb5bd; font-style: italic; }
      `}</style>

            <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem', color: '#212529' }}>{t('registrationWindow.title')}</h2>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                {t('registrationWindow.subtitle')}
            </p>

            <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#495057', marginRight: '10px' }}>
                    {t('registrationWindow.semesterLabel')}
                </label>
                <select
                    className="db-input"
                    value={selectedSemesterId ?? ''}
                    onChange={(e) => setSelectedSemesterId(Number(e.target.value))}
                >
                    {semesters.map((s) => (
                        <option key={s.id} value={s.id}>{s.isActive ? t('registrationWindow.semesterActive', { name: s.name }) : s.name}</option>
                    ))}
                </select>
            </div>

            {selectedSemester && (
                <form
                    onSubmit={handleSaveSemesterWindow}
                    style={{
                        display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end',
                        marginBottom: '24px', padding: '16px', background: '#fff',
                        border: '1px solid #dee2e6', borderRadius: '6px',
                    }}
                >
                    <div>
                        <div style={{ fontSize: '0.78rem', color: '#495057', marginBottom: '4px', fontWeight: 600 }}>
                            {t('registrationWindow.defaultOpen')}
                        </div>
                        <input
                            type="datetime-local"
                            className="db-input"
                            value={semesterForm.open}
                            onChange={(e) => setSemesterForm({ ...semesterForm, open: e.target.value })}
                        />
                    </div>
                    <div>
                        <div style={{ fontSize: '0.78rem', color: '#495057', marginBottom: '4px', fontWeight: 600 }}>
                            {t('registrationWindow.defaultClose')}
                        </div>
                        <input
                            type="datetime-local"
                            className="db-input"
                            value={semesterForm.close}
                            onChange={(e) => setSemesterForm({ ...semesterForm, close: e.target.value })}
                        />
                    </div>
                    <button type="submit" className="db-btn" style={{ background: '#645067', color: '#fff' }} disabled={savingSemester}>
                        {savingSemester ? t('common.saving') : t('registrationWindow.saveDefault')}
                    </button>
                    <span style={{ fontSize: '0.78rem', color: '#6c757d' }}>
                        {t('registrationWindow.defaultHint')}
                    </span>
                </form>
            )}

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>{t('registrationWindow.col.course')}</th>
                            <th>{t('registrationWindow.col.section')}</th>
                            <th>{t('registrationWindow.col.overrideOpen')}</th>
                            <th>{t('registrationWindow.col.overrideClose')}</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {sectionsInSemester.map((section) => {
                            const isSaving = savingSectionId === section.id;
                            const hasOverride = !!(section.registrationOpenDate || section.registrationCloseDate);
                            return (
                                <tr key={section.id}>
                                    <td>{section.courseName}</td>
                                    <td>{section.sectionCode}</td>
                                    <td>
                                        <input
                                            type="datetime-local"
                                            className="db-input"
                                            value={fieldValue(section, 'open')}
                                            onChange={(e) => setFieldValue(section.id, 'open', e.target.value)}
                                        />
                                        {!fieldValue(section, 'open') && (
                                            <div className="rw-inherit-note">{t('registrationWindow.inherits')}</div>
                                        )}
                                    </td>
                                    <td>
                                        <input
                                            type="datetime-local"
                                            className="db-input"
                                            value={fieldValue(section, 'close')}
                                            onChange={(e) => setFieldValue(section.id, 'close', e.target.value)}
                                        />
                                        {!fieldValue(section, 'close') && (
                                            <div className="rw-inherit-note">{t('registrationWindow.inherits')}</div>
                                        )}
                                    </td>
                                    <td style={{ display: 'flex', gap: '6px' }}>
                                        <button
                                            className="db-btn"
                                            style={{ background: '#2b8a3e', color: '#fff' }}
                                            disabled={isSaving}
                                            onClick={() => handleSaveSection(section)}
                                        >
                                            {isSaving ? t('common.saving') : t('common.save')}
                                        </button>
                                        {hasOverride && (
                                            <button
                                                className="db-btn"
                                                style={{ background: '#6c757d', color: '#fff' }}
                                                disabled={isSaving}
                                                onClick={() => clearSectionOverride(section.id)}
                                            >
                                                {t('common.clear')}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        {sectionsInSemester.length === 0 && (
                            <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('registrationWindow.noSections')}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

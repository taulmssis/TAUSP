import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';

const emptyForm = { name: '', startDate: '', endDate: '', isActive: false };

export default function SemesterManagementA() {
  const { t } = useLanguage();
  const errorText = useApiError();
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadSemesters() {
    try {
      const res = await apiFetch('/api/semesters', { method: 'GET' });
      if (!res.ok) throw new Error(await errorText(res));
      setSemesters(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadSemesters(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await apiFetch('/api/semesters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          startDate: form.startDate,
          endDate: form.endDate,
          isActive: form.isActive,
        }),
      });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      setForm(emptyForm);
      setShowAdd(false);
      await loadSemesters();
    } catch (err) {
      alert(t('semesters.createFailed', { reason: err.message }));
    } finally {
      setCreating(false);
    }
  };

  function startEditing(s) {
    setEditingId(s.id);
    setEditForm({ name: s.name, startDate: s.startDate, endDate: s.endDate, isActive: s.isActive });
  }

  function cancelEditing() {
    setEditingId(null);
    setEditForm(emptyForm);
  }

  const handleSaveEdit = async (id) => {
    setSaving(true);
    try {
      const res = await apiFetch(`/api/semesters/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editForm.name.trim(),
          startDate: editForm.startDate,
          endDate: editForm.endDate,
          isActive: editForm.isActive,
        }),
      });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      cancelEditing();
      await loadSemesters();
    } catch (err) {
      alert(t('semesters.updateFailed', { reason: err.message }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('semesters.confirmDelete'))) return;
    try {
      const res = await apiFetch(`/api/semesters/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      await loadSemesters();
    } catch (err) {
      alert(t('semesters.deleteFailed', { reason: err.message }));
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>{t('common.loading')}</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('semesters.loadFailed', { reason: error })}</div>;

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>{t('semesters.title')}</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? t('common.cancel') : t('semesters.addSemester')}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        {t('semesters.subtitle')}
      </p>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="text" placeholder={t('semesters.namePlaceholder')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="db-input" required style={{ width: '180px' }} />
          <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="db-input" required />
          <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="db-input" required />
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            {t('common.active')}
          </label>
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={creating}>
            {creating ? t('common.saving') : t('common.save')}
          </button>
        </form>
      )}

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>{t('common.name')}</th>
              <th>{t('semesters.col.startDate')}</th>
              <th>{t('semesters.col.endDate')}</th>
              <th>{t('common.active')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {semesters.map((s) => {
              const isEditingThisRow = editingId === s.id;
              return (
                <tr key={s.id}>
                  {isEditingThisRow ? (
                    <>
                      <td><input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="db-input" style={{ width: '160px' }} /></td>
                      <td><input type="date" value={editForm.startDate} onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })} className="db-input" /></td>
                      <td><input type="date" value={editForm.endDate} onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })} className="db-input" /></td>
                      <td>
                        <input type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} />
                      </td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={saving} onClick={() => handleSaveEdit(s.id)}>
                          {saving ? t('common.saving') : t('common.save')}
                        </button>
                        <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} onClick={cancelEditing}>{t('common.cancel')}</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{s.name}</td>
                      <td>{s.startDate}</td>
                      <td>{s.endDate}</td>
                      <td>{s.isActive ? '✓' : '—'}</td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="db-btn" style={{ background: '#0275d8', color: '#fff' }} onClick={() => startEditing(s)}>{t('common.edit')}</button>
                        <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(s.id)}>{t('common.delete')}</button>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            {semesters.length === 0 && (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('semesters.empty')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';

const emptyForm = { name: '', maxCreditsPerSemester: '', maxRetakesPerSemester: '', maxRetakes: '' };

export default function UniversityManagementA() {
  const { t } = useLanguage();
  const errorText = useApiError();
  const [universities, setUniversities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadUniversities() {
    try {
      const res = await apiFetch('/api/universities', { method: 'GET' });
      if (!res.ok) throw new Error(await errorText(res));
      setUniversities(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadUniversities(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await apiFetch('/api/universities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          maxCreditsPerSemester: parseFloat(form.maxCreditsPerSemester),
          maxRetakesPerSemester: parseInt(form.maxRetakesPerSemester, 10),
          maxRetakes: parseInt(form.maxRetakes, 10),
        }),
      });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      setForm(emptyForm);
      setShowAdd(false);
      await loadUniversities();
    } catch (err) {
      alert(t('universities.createFailed', { reason: err.message }));
    } finally {
      setCreating(false);
    }
  };

  function startEditing(u) {
    setEditingId(u.id);
    setEditForm({
      name: u.name,
      maxCreditsPerSemester: u.maxCreditsPerSemester,
      maxRetakesPerSemester: u.maxRetakesPerSemester,
      maxRetakes: u.maxRetakes,
    });
  }

  function cancelEditing() {
    setEditingId(null);
    setEditForm(emptyForm);
  }

  const handleSaveEdit = async (id) => {
    setSaving(true);
    try {
      const res = await apiFetch(`/api/universities/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editForm.name.trim(),
          maxCreditsPerSemester: parseFloat(editForm.maxCreditsPerSemester),
          maxRetakesPerSemester: parseInt(editForm.maxRetakesPerSemester, 10),
          maxRetakes: parseInt(editForm.maxRetakes, 10),
        }),
      });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      cancelEditing();
      await loadUniversities();
    } catch (err) {
      alert(t('universities.updateFailed', { reason: err.message }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('universities.confirmDelete'))) return;
    try {
      const res = await apiFetch(`/api/universities/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      await loadUniversities();
    } catch (err) {
      alert(t('universities.deleteFailed', { reason: err.message }));
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>{t('common.loading')}</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('universities.loadFailed', { error })}</div>;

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
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>{t('universities.title')}</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? t('common.cancel') : t('universities.addUniversity')}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        {t('universities.subtitle')}
      </p>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="text" placeholder={t('universities.namePlaceholder')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="db-input" required style={{ width: '200px' }} />
          <input type="number" step="0.5" placeholder={t('universities.maxCreditsPlaceholder')} value={form.maxCreditsPerSemester} onChange={(e) => setForm({ ...form, maxCreditsPerSemester: e.target.value })} className="db-input" required style={{ width: '150px' }} />
          <input type="number" placeholder={t('universities.maxRetakesSemesterPlaceholder')} value={form.maxRetakesPerSemester} onChange={(e) => setForm({ ...form, maxRetakesPerSemester: e.target.value })} className="db-input" required style={{ width: '140px' }} />
          <input type="number" placeholder={t('universities.maxRetakesTotalPlaceholder')} value={form.maxRetakes} onChange={(e) => setForm({ ...form, maxRetakes: e.target.value })} className="db-input" required style={{ width: '130px' }} />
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
              <th>{t('universities.maxCreditsHeader')}</th>
              <th>{t('universities.maxRetakesSemesterHeader')}</th>
              <th>{t('universities.maxRetakesTotalHeader')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {universities.map((u) => {
              const isEditingThisRow = editingId === u.id;
              return (
                <tr key={u.id}>
                  {isEditingThisRow ? (
                    <>
                      <td><input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="db-input" style={{ width: '180px' }} /></td>
                      <td><input type="number" step="0.5" value={editForm.maxCreditsPerSemester} onChange={(e) => setEditForm({ ...editForm, maxCreditsPerSemester: e.target.value })} className="db-input" style={{ width: '100px' }} /></td>
                      <td><input type="number" value={editForm.maxRetakesPerSemester} onChange={(e) => setEditForm({ ...editForm, maxRetakesPerSemester: e.target.value })} className="db-input" style={{ width: '90px' }} /></td>
                      <td><input type="number" value={editForm.maxRetakes} onChange={(e) => setEditForm({ ...editForm, maxRetakes: e.target.value })} className="db-input" style={{ width: '90px' }} /></td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={saving} onClick={() => handleSaveEdit(u.id)}>
                          {saving ? t('common.saving') : t('common.save')}
                        </button>
                        <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} onClick={cancelEditing}>{t('common.cancel')}</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{u.name}</td>
                      <td>{u.maxCreditsPerSemester}</td>
                      <td>{u.maxRetakesPerSemester}</td>
                      <td>{u.maxRetakes}</td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="db-btn" style={{ background: '#0275d8', color: '#fff' }} onClick={() => startEditing(u)}>{t('common.edit')}</button>
                        <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(u.id)}>{t('common.delete')}</button>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            {universities.length === 0 && (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('universities.empty')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

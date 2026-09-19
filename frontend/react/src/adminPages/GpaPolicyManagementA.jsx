import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';

const emptyForm = { universityId: '', minCGPA: '', maxCGPA: '', maxCreditsPerSemester: '', maxRetakesPerSemester: '' };

export default function GpaPolicyManagementA() {
  const { t } = useLanguage();
  const errorText = useApiError();
  const [policies, setPolicies] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    try {
      const [policiesRes, universitiesRes] = await Promise.all([
        apiFetch('/api/universitygpapolicies', { method: 'GET' }),
        apiFetch('/api/universities', { method: 'GET' }),
      ]);
      if (!policiesRes.ok) throw new Error(await errorText(policiesRes));
      if (!universitiesRes.ok) throw new Error(await errorText(universitiesRes));
      setPolicies(await policiesRes.json());
      setUniversities(await universitiesRes.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  function getUniversityName(universityId) {
    const uni = universities.find((u) => u.id === universityId);
    return uni ? uni.name : `#${universityId}`;
  }

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.universityId) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/universitygpapolicies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          universityID: Number(form.universityId),
          minCGPA: parseFloat(form.minCGPA),
          maxCGPA: parseFloat(form.maxCGPA),
          maxCreditsPerSemester: parseFloat(form.maxCreditsPerSemester),
          maxRetakesPerSemester: parseInt(form.maxRetakesPerSemester, 10),
        }),
      });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      setForm(emptyForm);
      setShowAdd(false);
      await loadAll();
    } catch (err) {
      alert(t('gpaPolicies.createFailed', { reason: err.message }));
    } finally {
      setCreating(false);
    }
  };

  function startEditing(p) {
    setEditingId(p.id);
    setEditForm({
      universityId: p.universityID,
      minCGPA: p.minCGPA,
      maxCGPA: p.maxCGPA,
      maxCreditsPerSemester: p.maxCreditsPerSemester,
      maxRetakesPerSemester: p.maxRetakesPerSemester,
    });
  }

  function cancelEditing() {
    setEditingId(null);
    setEditForm(emptyForm);
  }

  const handleSaveEdit = async (id) => {
    setSaving(true);
    try {
      const res = await apiFetch(`/api/universitygpapolicies/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          minCGPA: parseFloat(editForm.minCGPA),
          maxCGPA: parseFloat(editForm.maxCGPA),
          maxCreditsPerSemester: parseFloat(editForm.maxCreditsPerSemester),
          maxRetakesPerSemester: parseInt(editForm.maxRetakesPerSemester, 10),
        }),
      });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      cancelEditing();
      await loadAll();
    } catch (err) {
      alert(t('gpaPolicies.updateFailed', { reason: err.message }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('gpaPolicies.confirmDelete'))) return;
    try {
      const res = await apiFetch(`/api/universitygpapolicies/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(await errorText(res));
      }
      await loadAll();
    } catch (err) {
      alert(t('gpaPolicies.deleteFailed', { reason: err.message }));
    }
  };

  if (loading) return <div style={{ padding: '24px' }}>{t('common.loading')}</div>;
  if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('gpaPolicies.loadFailed', { error })}</div>;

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
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>{t('gpaPolicies.title')}</h2>
        <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? t('common.cancel') : t('gpaPolicies.addPolicy')}
        </button>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        {t('gpaPolicies.subtitle')}
      </p>

      {showAdd && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select value={form.universityId} onChange={(e) => setForm({ ...form, universityId: e.target.value })} className="db-input" required style={{ width: '160px' }}>
            <option value="">{t('gpaPolicies.selectUniversity')}</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
          <input type="number" step="0.01" placeholder={t('gpaPolicies.minCgpa')} value={form.minCGPA} onChange={(e) => setForm({ ...form, minCGPA: e.target.value })} className="db-input" required style={{ width: '100px' }} />
          <input type="number" step="0.01" placeholder={t('gpaPolicies.maxCgpa')} value={form.maxCGPA} onChange={(e) => setForm({ ...form, maxCGPA: e.target.value })} className="db-input" required style={{ width: '100px' }} />
          <input type="number" step="0.5" placeholder={t('gpaPolicies.maxCreditsPlaceholder')} value={form.maxCreditsPerSemester} onChange={(e) => setForm({ ...form, maxCreditsPerSemester: e.target.value })} className="db-input" required style={{ width: '150px' }} />
          <input type="number" placeholder={t('gpaPolicies.maxRetakesPlaceholder')} value={form.maxRetakesPerSemester} onChange={(e) => setForm({ ...form, maxRetakesPerSemester: e.target.value })} className="db-input" required style={{ width: '140px' }} />
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={creating}>
            {creating ? t('common.saving') : t('common.save')}
          </button>
        </form>
      )}

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>{t('gpaPolicies.universityHeader')}</th>
              <th>{t('gpaPolicies.minCgpa')}</th>
              <th>{t('gpaPolicies.maxCgpa')}</th>
              <th>{t('gpaPolicies.maxCreditsHeader')}</th>
              <th>{t('gpaPolicies.maxRetakesHeader')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {policies.map((p) => {
              const isEditingThisRow = editingId === p.id;
              return (
                <tr key={p.id}>
                  {isEditingThisRow ? (
                    <>
                      <td>{getUniversityName(p.universityID)}</td>
                      <td><input type="number" step="0.01" value={editForm.minCGPA} onChange={(e) => setEditForm({ ...editForm, minCGPA: e.target.value })} className="db-input" style={{ width: '80px' }} /></td>
                      <td><input type="number" step="0.01" value={editForm.maxCGPA} onChange={(e) => setEditForm({ ...editForm, maxCGPA: e.target.value })} className="db-input" style={{ width: '80px' }} /></td>
                      <td><input type="number" step="0.5" value={editForm.maxCreditsPerSemester} onChange={(e) => setEditForm({ ...editForm, maxCreditsPerSemester: e.target.value })} className="db-input" style={{ width: '100px' }} /></td>
                      <td><input type="number" value={editForm.maxRetakesPerSemester} onChange={(e) => setEditForm({ ...editForm, maxRetakesPerSemester: e.target.value })} className="db-input" style={{ width: '90px' }} /></td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={saving} onClick={() => handleSaveEdit(p.id)}>
                          {saving ? t('common.saving') : t('common.save')}
                        </button>
                        <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} onClick={cancelEditing}>{t('common.cancel')}</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{getUniversityName(p.universityID)}</td>
                      <td>{p.minCGPA}</td>
                      <td>{p.maxCGPA}</td>
                      <td>{p.maxCreditsPerSemester}</td>
                      <td>{p.maxRetakesPerSemester}</td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="db-btn" style={{ background: '#0275d8', color: '#fff' }} onClick={() => startEditing(p)}>{t('common.edit')}</button>
                        <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(p.id)}>{t('common.delete')}</button>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            {policies.length === 0 && (
              <tr><td colSpan="6" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('gpaPolicies.empty')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

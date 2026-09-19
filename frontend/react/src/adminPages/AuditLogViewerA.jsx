import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';

const EVENT_TYPES = [
  'LoginSucceeded', 'LoginFailed', 'Logout', 'LogoutFailed',
  'PasswordChanged', 'PasswordChangeFailed', 'RefreshFailed', 'RefreshTokenIssued',
  'RefreshTokenRevoked', 'RefreshTokenReuseDetected', 'RateLimitExceeded',
  'AuthorizationDenied', 'ResourceAccessDenied', 'AccountLocked', 'AccountUnlocked',
  'LoginBlockedAccountLocked', 'UserCreated', 'UserUpdated', 'UserDeleted',
  'UserRoleChanged', 'UserActivated', 'UserDeactivated', 'PasswordResetByAdmin',
  'UniversityCreated', 'UniversityUpdated', 'UniversityDeleted',
  'GpaPolicyCreated', 'GpaPolicyUpdated', 'GpaPolicyDeleted',
  'DepartmentCreated', 'DepartmentUpdated', 'DepartmentDeleted',
  'FacultyCreated', 'FacultyUpdated', 'FacultyDeleted',
  'CourseCreated', 'CourseUpdated', 'CourseDeleted',
  'SemesterCreated', 'SemesterUpdated', 'SemesterDeleted',
  'SectionCreated', 'SectionUpdated', 'SectionDeleted', 'SectionStaffAdded', 'SectionStaffRemoved',
  'EnrollmentCreated', 'EnrollmentWithdrawn',
  'AssignmentCreated', 'AssignmentUpdated', 'AssignmentDeleted',
  'AssignmentMaterialUploaded', 'AssignmentMaterialDeleted',
  'CourseMaterialCreated', 'CourseMaterialDeleted',
  'AssessmentCreated', 'AssessmentUpdated', 'AssessmentDeleted',
  'AssessmentResultUpserted', 'SectionGradeSubmitted',
  'SubmissionCreated', 'SubmissionDeleted',
  'AnnouncementCreated', 'AnnouncementUpdated', 'AnnouncementDeleted',
];

const PAGE_SIZE = 25;

export default function AuditLogViewerA() {
  const { t, fmt } = useLanguage();
  const errorText = useApiError();

  // Event names are wire values (query parameter / server field); only the displayed label is localized.
  // Unknown names fall back to the raw enum name.
  const eventLabel = (name) => {
    if (name == null || name === '') return '';
    const key = `audit.event.${name}`;
    const label = t(key);
    return label === key ? name : label;
  };

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  const [eventType, setEventType] = useState('');
  const [userId, setUserId] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  async function loadLogs(targetPage) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (eventType) params.set('eventType', eventType);
      if (userId) params.set('userId', userId);
      if (ipAddress) params.set('ipAddress', ipAddress);
      if (from) params.set('from', new Date(from).toISOString());
      if (to) params.set('to', new Date(to).toISOString());
      params.set('page', targetPage);
      params.set('pageSize', PAGE_SIZE);

      const res = await apiFetch(`/api/audit?${params.toString()}`, { method: 'GET' });
      if (!res.ok) throw new Error(await errorText(res));
      setLogs(await res.json());
      setPage(targetPage);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadLogs(1); }, []);

  const handleFilter = (e) => {
    e.preventDefault();
    loadLogs(1);
  };

  const handleClear = () => {
    setEventType('');
    setUserId('');
    setIpAddress('');
    setFrom('');
    setTo('');
    loadLogs(1);
  };

  if (error) return <div style={{ padding: '24px', color: 'red' }}>{t('audit.loadFailed', { error })}</div>;

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem; }
        .db-table th, .db-table td { padding: 8px 12px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.72rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.85rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
      `}</style>

      <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem', color: '#212529' }}>{t('audit.title')}</h2>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        {t('audit.subtitle')}
      </p>

      <form onSubmit={handleFilter} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="db-input" style={{ width: '200px' }}>
          <option value="">{t('audit.allEventTypes')}</option>
          {EVENT_TYPES.map((type) => <option key={type} value={type}>{eventLabel(type)}</option>)}
        </select>
        <input type="number" placeholder={t('audit.userIdPlaceholder')} value={userId} onChange={(e) => setUserId(e.target.value)} className="db-input" style={{ width: '100px' }} />
        <input type="text" placeholder={t('audit.ipPlaceholder')} value={ipAddress} onChange={(e) => setIpAddress(e.target.value)} className="db-input" style={{ width: '140px' }} />
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="db-input" title={t('audit.from')} />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="db-input" title={t('audit.to')} />
        <button type="submit" className="db-btn" style={{ background: '#645067', color: '#fff' }}>{t('audit.filter')}</button>
        <button type="button" className="db-btn" style={{ background: '#6c757d', color: '#fff' }} onClick={handleClear}>{t('common.clear')}</button>
      </form>

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>{t('audit.col.time')}</th>
              <th>{t('audit.col.event')}</th>
              <th>{t('audit.col.user')}</th>
              <th>{t('audit.col.ip')}</th>
              <th>{t('audit.col.details')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('common.loading')}</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>{t('audit.empty')}</td></tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmt.dateTime(l.createdAt)}</td>
                  <td>{eventLabel(l.eventType)}</td>
                  <td>{l.username || (l.userID != null ? `#${l.userID}` : '—')}</td>
                  <td>{l.ipAddress || '—'}</td>
                  <td>{l.details || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
        <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} disabled={page <= 1 || loading} onClick={() => loadLogs(page - 1)}>
          {t('audit.previous')}
        </button>
        <span style={{ fontSize: '0.85rem', color: '#495057', alignSelf: 'center' }}>{t('common.page', { n: page })}</span>
        <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} disabled={logs.length < PAGE_SIZE || loading} onClick={() => loadLogs(page + 1)}>
          {t('audit.next')}
        </button>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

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
      if (!res.ok) throw new Error(`Status: ${res.status}`);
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

  if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load audit log: {error}</div>;

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem; }
        .db-table th, .db-table td { padding: 8px 12px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.72rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.85rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
      `}</style>

      <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem', color: '#212529' }}>Audit Log</h2>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        System-wide record of security and data-changing events.
      </p>

      <form onSubmit={handleFilter} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="db-input" style={{ width: '200px' }}>
          <option value="">All event types</option>
          {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="number" placeholder="User ID" value={userId} onChange={(e) => setUserId(e.target.value)} className="db-input" style={{ width: '100px' }} />
        <input type="text" placeholder="IP address" value={ipAddress} onChange={(e) => setIpAddress(e.target.value)} className="db-input" style={{ width: '140px' }} />
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="db-input" title="From" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="db-input" title="To" />
        <button type="submit" className="db-btn" style={{ background: '#645067', color: '#fff' }}>Filter</button>
        <button type="button" className="db-btn" style={{ background: '#6c757d', color: '#fff' }} onClick={handleClear}>Clear</button>
      </form>

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Event</th>
              <th>User</th>
              <th>IP Address</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>Loading...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No matching audit events.</td></tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{new Date(l.createdAt).toLocaleString()}</td>
                  <td>{l.eventType}</td>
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
          ← Previous
        </button>
        <span style={{ fontSize: '0.85rem', color: '#495057', alignSelf: 'center' }}>Page {page}</span>
        <button className="db-btn" style={{ background: '#6c757d', color: '#fff' }} disabled={logs.length < PAGE_SIZE || loading} onClick={() => loadLogs(page + 1)}>
          Next →
        </button>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';

export default function RegistrationPage() {
  // Max credit threshold (defaulting to 20.0 unless configured via API)
  const maxSemesterCredits = 20.0;

  // API State
  const [semester, setSemester] = useState(null);
  const [available, setAvailable] = useState([]);
  const [myEnrollments, setMyEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Form & Action State
  const [search, setSearch] = useState('');
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(null);
  const [registeringId, setRegisteringId] = useState(null);
  const [dropping, setDropping] = useState(false);

  // Feedback Messages
  const [errorMessage, setErrorMessage] = useState('');
  const [warningMessage, setWarningMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      // 1. Load active semester
      const semRes = await apiFetch('/api/semesters', { method: 'GET' });
      if (!semRes.ok) throw new Error(`Failed to load semesters (${semRes.status})`);
      const semesters = await semRes.json();
      const activeSemester = (Array.isArray(semesters) ? semesters : []).find((s) => s.isActive) || null;
      setSemester(activeSemester);

      // 2. Load my registered courses
      const enrollRes = await apiFetch('/api/students/me/enrollment', { method: 'GET' });
      if (!enrollRes.ok) throw new Error(`Failed to load your enrollments (${enrollRes.status})`);
      const enrollData = await enrollRes.json();
      const enrolled = (Array.isArray(enrollData) ? enrollData : []).filter((e) => e.status === 'Enrolled');
      setMyEnrollments(enrolled);

      // 3. Load available sections
      if (activeSemester) {
        const availRes = await apiFetch(
          `/api/students/me/enrollment/available?semesterId=${activeSemester.id}`,
          { method: 'GET' }
        );
        if (!availRes.ok) throw new Error(`Failed to load available sections (${availRes.status})`);
        const availData = await availRes.json();
        const enrolledSectionIds = new Set(enrolled.map((e) => e.sectionID));
        setAvailable(
          (Array.isArray(availData) ? availData : []).filter((s) => !enrolledSectionIds.has(s.sectionID))
        );
      } else {
        setAvailable([]);
      }
    } catch (err) {
      setLoadError(err.message || 'Failed to load registration data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Derived Calculations (Restoring Peer's Credit Tracker)
  const usedCredits = myEnrollments.reduce((sum, item) => sum + (Number(item.credits) || 0), 0);
  const remainingCredits = maxSemesterCredits - usedCredits;

  // Handle Course Registration
  const handleRegister = async (section) => {
    setErrorMessage('');
    setWarningMessage('');
    setSuccessMessage('');
    setRegisteringId(section.sectionID);

    // Client-side Schedule Conflict Check (Peer's Feature)
    const hasOverlap = myEnrollments.some((e) => e.schedule && section.schedule && e.schedule === section.schedule);

    try {
      const res = await apiFetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionID: section.sectionID }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || `Could not register for this section (${res.status}).`);
      }

      if (hasOverlap) {
        setWarningMessage(`Successfully registered for ${section.courseCode}, but note a schedule overlap (${section.schedule}).`);
      } else {
        setSuccessMessage(`Successfully registered for ${section.courseCode}!`);
      }

      await loadAll();
    } catch (err) {
      setErrorMessage(err.message || 'Could not register for this section.');
    } finally {
      setRegisteringId(null);
    }
  };

  // Handle Drop Course
  const handleDrop = async () => {
    if (!selectedEnrollmentId) return;
    setErrorMessage('');
    setWarningMessage('');
    setSuccessMessage('');
    setDropping(true);

    try {
      const res = await apiFetch(`/api/enrollments/${selectedEnrollmentId}/withdraw`, {
        method: 'PUT',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || `Could not drop this course (${res.status}).`);
      }
      setSelectedEnrollmentId(null);
      setSuccessMessage('Course dropped successfully.');
      await loadAll();
    } catch (err) {
      setErrorMessage(err.message || 'Could not drop this course.');
    } finally {
      setDropping(false);
    }
  };

  // Filter sections by search query
  const filteredAvailable = available.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.courseCode?.toLowerCase().includes(q) ||
      s.courseName?.toLowerCase().includes(q) ||
      s.sectionCode?.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <main className="content enrollment-content">
        <p>Loading registration data...</p>
      </main>
    );
  }

  return (
    <main className="content enrollment-content">
      <div className="enroll-title" style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
        Course Registration {semester && <span style={{ fontSize: '1rem', color: '#666' }}>({semester.name})</span>}
      </div>

      {/* 1. CREDIT STATS HEADER (Restored from Peer's Version) */}
      <section className="widget-box" style={{ background: '#f6eff7', borderLeft: '4px solid #645067', padding: '16px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '20px', background: '#fff', padding: '10px 16px', borderRadius: '6px', border: '1px solid #e0e0e0' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#666', display: 'block' }}>Max Limit</span>
              <strong style={{ fontSize: '1rem', color: '#333' }}>{maxSemesterCredits.toFixed(2)}</strong>
            </div>
            <div style={{ borderLeft: '1px solid #ddd', paddingLeft: '16px' }}>
              <span style={{ fontSize: '0.75rem', color: '#666', display: 'block' }}>Used Credits</span>
              <strong style={{ fontSize: '1rem', color: '#ba122b' }}>{usedCredits.toFixed(2)}</strong>
            </div>
            <div style={{ borderLeft: '1px solid #ddd', paddingLeft: '16px' }}>
              <span style={{ fontSize: '0.75rem', color: '#666', display: 'block' }}>Available Credits</span>
              <strong style={{ fontSize: '1rem', color: '#10b981' }}>{remainingCredits.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEEDBACK ALERTS */}
      {loadError && (
        <div style={{ padding: '12px 16px', background: '#fde8e8', color: '#ba122b', borderRadius: '6px', border: '1px solid #f8b4b4', marginBottom: '12px' }}>
          <i className="fa-solid fa-circle-xmark" style={{ marginRight: '8px' }}></i>
          {loadError}
        </div>
      )}

      {errorMessage && (
        <div style={{ padding: '12px 16px', background: '#fde8e8', color: '#ba122b', borderRadius: '6px', border: '1px solid #f8b4b4', marginBottom: '12px' }}>
          <i className="fa-solid fa-circle-xmark" style={{ marginRight: '8px' }}></i>
          {errorMessage}
        </div>
      )}

      {warningMessage && (
        <div style={{ padding: '12px 16px', background: '#fffbeb', color: '#b45309', borderRadius: '6px', border: '1px solid #fde68a', marginBottom: '12px' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i>
          {warningMessage}
        </div>
      )}

      {successMessage && (
        <div style={{ padding: '12px 16px', background: '#def7ec', color: '#03543f', borderRadius: '6px', border: '1px solid #84e1bc', marginBottom: '12px' }}>
          <i className="fa-solid fa-circle-check" style={{ marginRight: '8px' }}></i>
          {successMessage}
        </div>
      )}

      {/* 3. REGISTERED COURSES TABLE (With restored Credit, Schedule, Prereq columns) */}
      <section className="widget-box" style={{ marginBottom: '24px' }}>
        <h4 className="block-title">My Registered Courses</h4>
        {myEnrollments.length === 0 ? (
          <p className="no-courses-msg">You aren't registered for any courses this semester yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="enroll-table" style={{ width: '100%', textAlign: 'left' }}>
              <thead>
                <tr>
                  <th>Select</th>
                  <th>Section / Code</th>
                  <th>Course Name</th>
                  <th>Credit</th>
                  <th>Schedule</th>
                  <th>Prerequisite</th>
                  <th>Attempt</th>
                </tr>
              </thead>
              <tbody>
                {myEnrollments.map((en) => (
                  <tr key={en.enrollmentId}>
                    <td>
                      <input
                        type="radio"
                        name="selectedEnrollment"
                        checked={selectedEnrollmentId === en.enrollmentId}
                        onChange={() => setSelectedEnrollmentId(en.enrollmentId)}
                      />
                    </td>
                    <td><strong>{en.sectionCode || en.courseCode}</strong></td>
                    <td>{en.courseName}</td>
                    <td>{Number(en.credits || 0).toFixed(2)}</td>
                    <td>{en.schedule || 'N/A'}</td>
                    <td>{en.prereq || 'NONE'}</td>
                    <td>{en.attemptNo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="enroll-actions" style={{ marginTop: '12px' }}>
          <button
            type="button"
            className="enroll-btn btn-danger"
            onClick={handleDrop}
            disabled={!selectedEnrollmentId || dropping}
          >
            {dropping ? 'Dropping...' : 'Drop Selected Course'}
          </button>
        </div>
      </section>

      {/* 4. AVAILABLE SECTIONS TABLE (With combined Search & Live API Registration) */}
      <section className="widget-box">
        <h4 className="block-title">Available Sections</h4>
        <div className="add-course-form" style={{ marginBottom: '12px' }}>
          <div className="form-group">
            <label htmlFor="sectionSearch" style={{ marginRight: '8px' }}>Search:</label>
            <input
              id="sectionSearch"
              type="text"
              placeholder="Filter by course code or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="enroll-input"
              style={{ minWidth: '220px', padding: '6px 12px' }}
            />
          </div>
        </div>

        {!semester ? (
          <p className="no-courses-msg">Section availability will appear once a semester is open for registration.</p>
        ) : filteredAvailable.length === 0 ? (
          <p className="no-courses-msg">
            {available.length === 0 ? 'No sections are open for registration right now.' : 'No sections match your search.'}
          </p>
        ) : (
          <div className="table-responsive">
            <table className="enroll-table" style={{ width: '100%', textAlign: 'left' }}>
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Section</th>
                  <th>Credit</th>
                  <th>Schedule</th>
                  <th>Capacity</th>
                  <th>Eligibility</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAvailable.map((s) => (
                  <tr key={s.sectionID}>
                    <td><strong>{s.courseCode}</strong></td>
                    <td>{s.courseName}</td>
                    <td>{s.sectionCode}</td>
                    <td>{Number(s.credits || 0).toFixed(2)}</td>
                    <td>{s.schedule || 'N/A'}</td>
                    <td>{s.enrolledCount} / {s.capacity}</td>
                    <td>
                      {s.isEligible ? (
                        <span style={{ color: '#03543f', background: '#def7ec', padding: '2px 8px', borderRadius: '4px', fontSize: '0.78rem', fontWeight: 600 }}>
                          Eligible
                        </span>
                      ) : (
                        <span style={{ color: '#b45309', background: '#fffbeb', padding: '2px 8px', borderRadius: '4px', fontSize: '0.78rem', fontWeight: 600 }}>
                          {s.ineligibilityReason || 'Not eligible'}
                        </span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="enroll-btn btn-primary"
                        disabled={!s.isEligible || registeringId === s.sectionID}
                        onClick={() => handleRegister(s)}
                      >
                        {registeringId === s.sectionID ? 'Registering...' : 'Register'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

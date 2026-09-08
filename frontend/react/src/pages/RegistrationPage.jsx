import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { apiFetch } from '../utils/api';
import './RegistrationPage.css';

const Icon = {
    Cap: (p) => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M12 3 2 8l10 5 10-5-10-5Z" strokeLinejoin="round" />
            <path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5" strokeLinejoin="round" />
            <path d="M22 8v6" strokeLinecap="round" />
        </svg>
    ),
    XCircle: (p) => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="12" r="9" />
            <path d="m9.5 9.5 5 5m0-5-5 5" strokeLinecap="round" />
        </svg>
    ),
    Close: (p) => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" {...p}>
            <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
        </svg>
    ),
    Warning: (p) => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M12 3.5 2.5 20h19L12 3.5Z" strokeLinejoin="round" />
            <path d="M12 10v4.5M12 17.5h.01" strokeLinecap="round" />
        </svg>
    ),
    CheckCircle: (p) => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12.5l2.5 2.5L16 9.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    ),
    Bookmark: (p) => (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M6 3.5h12v17l-6-4-6 4v-17Z" strokeLinejoin="round" />
        </svg>
    ),
    Layers: (p) => (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M12 3 3 8l9 5 9-5-9-5Z" strokeLinejoin="round" />
            <path d="M3 12l9 5 9-5M3 16l9 5 9-5" strokeLinejoin="round" />
        </svg>
    ),
    Search: (p) => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" strokeLinecap="round" />
        </svg>
    ),
    CalendarOff: (p) => (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
            <path d="m9 14 6 6m0-6-6 6" strokeLinecap="round" />
        </svg>
    ),
    Clock: (p) => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    ),
    ClockBig: (p) => (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3.5 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    ),
    Hash: (p) => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M9 3.5 7 20.5M17 3.5l-2 17M4 8.5h16M3.3 15.5h16" strokeLinecap="round" />
        </svg>
    ),
    Refresh: (p) => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M20 11a8 8 0 1 0-2.3 5.7" strokeLinecap="round" />
            <path d="M20 5v6h-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    ),
    ChalkboardUser: (p) => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="8" r="3.2" />
            <path d="M5.5 20c1.2-3.5 3.7-5.3 6.5-5.3s5.3 1.8 6.5 5.3" strokeLinecap="round" />
        </svg>
    ),
    Users: (p) => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="9" cy="8" r="3" />
            <path d="M2.5 20c0-3.3 2.9-5.8 6.5-5.8s6.5 2.5 6.5 5.8" strokeLinecap="round" />
            <path d="M15.5 4.8a3 3 0 0 1 0 5.8M21.5 20c0-2.6-1.9-4.8-4.7-5.6" strokeLinecap="round" />
        </svg>
    ),
    Info: (p) => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5.5M12 8h.01" strokeLinecap="round" />
        </svg>
    ),
    Lock: (p) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <rect x="5" y="10.5" width="14" height="9" rx="2" />
            <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" strokeLinecap="round" />
        </svg>
    ),
    Close: (p) => (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" {...p}>
            <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
        </svg>
    ),
    Rotate: (p) => (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5" strokeLinecap="round" />
            <path d="M20 4v4.5h-4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    ),
};

// Deterministic accent color per course code, so the same course always
// gets the same card color across renders. Palette is built from the same
// family of hues as .banner-purple / .banner-teal / .banner-blue /
// .banner-yellow already used for course cards elsewhere in the portal.
const ACCENTS = ['purple', 'teal', 'blue', 'yellow', 'cyan', 'rose', 'indigo'];
function accentFor(key) {
    const str = String(key || '');
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    return ACCENTS[hash % ACCENTS.length];
}

function seatStatus(section) {
    const capacity = section.capacity ?? 0;
    const enrolledCount = section.enrolledCount ?? 0;
    const remaining = capacity - enrolledCount;
    if (remaining <= 0) return { label: 'Full', tone: 'full', remaining };
    if (remaining <= 3) return { label: `${remaining} left`, tone: 'low', remaining };
    return { label: `${remaining} open`, tone: 'open', remaining };
}

export default function RegistrationPage() {
    // Max credit threshold (defaulting to 20.0 unless configured via API)
    const maxSemesterCredits = 20.0;

    // API State
    const [semester, setSemester] = useState(null);
    const [available, setAvailable] = useState([]);
    const [myEnrollments, setMyEnrollments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [refreshing, setRefreshing] = useState(false);

    // Form & Action State
    const [search, setSearch] = useState('');
    const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(null);
    const [registeringId, setRegisteringId] = useState(null);
    const [dropping, setDropping] = useState(false);

    // Feedback Messages
    const [errorMessage, setErrorMessage] = useState('');
    const [warningMessage, setWarningMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // Detail modals (card-based browsing instead of tables)
    const [modalSection, setModalSection] = useState(null); // available-section detail
    const [modalEnrollment, setModalEnrollment] = useState(null); // registered-course detail

   
    const loadAll = useCallback(async ({ silent = false } = {}) => {
        if (!silent) setLoading(true);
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
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadAll({ silent: true });
        setRefreshing(false);
    };

    // Close modals on Escape
    useEffect(() => {
        function onKeyDown(e) {
            if (e.key === 'Escape') {
                setModalSection(null);
                setModalEnrollment(null);
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    // Derived Calculations (Restoring Peer's Credit Tracker)
    const usedCredits = myEnrollments.reduce((sum, item) => sum + (Number(item.credits) || 0), 0);
    const remainingCredits = maxSemesterCredits - usedCredits;
    const creditPct = Math.min(100, Math.max(0, (usedCredits / maxSemesterCredits) * 100));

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

            setModalSection(null);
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
            setModalEnrollment(null);
            setSuccessMessage('Course dropped successfully.');
            await loadAll();
        } catch (err) {
            setErrorMessage(err.message || 'Could not drop this course.');
        } finally {
            setDropping(false);
        }
    };

    // Filter sections by search query
    const filteredAvailable = useMemo(
        () =>
            available.filter((s) => {
                const q = search.trim().toLowerCase();
                if (!q) return true;
                return (
                    s.courseCode?.toLowerCase().includes(q) ||
                    s.courseName?.toLowerCase().includes(q) ||
                    s.sectionCode?.toLowerCase().includes(q)
                );
            }),
        [available, search]
    );

    if (loading) {
        return (
            <>
                <TopBar />
                <main className="content enrollment-content reg-page">
                    <p>Loading registration data...</p>
                </main>
            </>
        );
    }

    return (
        <>
            <TopBar />
            <main className="content enrollment-content reg-page">
                {/* ---------------- Page header ---------------- */}
                <header className="reg-header">
                    <div className="reg-header-text">
                        <h1 className="reg-title">
                            <Icon.Cap className="reg-title-icon" /> Course Registration
                        </h1>
                        <p className="reg-subtitle">
                            Browse open sections and manage your current schedule
                            {semester ? <> for <strong>{semester.name}</strong></> : null}.
                        </p>
                    </div>

                    {/* CREDIT STATS */}
                    <div className="reg-credit-card">
                        <div className="reg-credit-stat">
                            <span className="reg-credit-label">Max Limit</span>
                            <strong className="reg-credit-value">{maxSemesterCredits.toFixed(2)}</strong>
                        </div>
                        <div className="reg-credit-stat reg-credit-used">
                            <span className="reg-credit-label">Used</span>
                            <strong className="reg-credit-value">{usedCredits.toFixed(2)}</strong>
                        </div>
                        <div className="reg-credit-stat reg-credit-remaining">
                            <span className="reg-credit-label">Available</span>
                            <strong className="reg-credit-value">{remainingCredits.toFixed(2)}</strong>
                        </div>
                        <div className="reg-credit-bar">
                            <div className="reg-credit-bar-fill" style={{ width: `${creditPct}%` }} />
                        </div>
                    </div>
                </header>

                {/* FEEDBACK ALERTS */}
                {loadError && (
                    <div className="reg-alert reg-alert-error">
                        <Icon.XCircle />
                        {loadError}
                    </div>
                )}
                {errorMessage && (
                    <div className="reg-alert reg-alert-error">
                        <Icon.XCircle />
                        {errorMessage}
                    </div>
                )}
                {warningMessage && (
                    <div className="reg-alert reg-alert-warning">
                        <Icon.Warning />
                        {warningMessage}
                    </div>
                )}
                {successMessage && (
                    <div className="reg-alert reg-alert-success">
                        <Icon.CheckCircle />
                        {successMessage}
                    </div>
                )}

                {/* MY REGISTERED COURSES */}
                <section className="widget-box reg-section">
                    <div className="reg-section-head">
                        <h4 className="block-title">
                            <Icon.Bookmark className="reg-section-icon" /> My Registered Courses
                            <span className="reg-count-pill">{myEnrollments.length}</span>
                        </h4>
                    </div>

                    {myEnrollments.length === 0 ? (
                        <EmptyState
                            icon={<Icon.CalendarOff />}
                            title="You aren't registered for any courses this semester yet."
                            hint="Browse Available Sections below and click a card to register."
                        />
                    ) : (
                        <div className="reg-card-grid">
                            {myEnrollments.map((en) => (
                                <button
                                    type="button"
                                    key={en.enrollmentId}
                                    className={`reg-card reg-accent-${accentFor(en.sectionCode || en.courseName)} reg-registered-card`}
                                    onClick={() => {
                                        setSelectedEnrollmentId(en.enrollmentId);
                                        setModalEnrollment(en);
                                    }}
                                >
                                    <div className="reg-card-banner">
                                        <span className="reg-card-code">{en.sectionCode || en.courseCode}</span>
                                        <span className="reg-badge reg-badge-enrolled">
                                            <Icon.CheckCircle /> Enrolled
                                        </span>
                                    </div>
                                    <div className="reg-card-body">
                                        <h5 className="reg-card-name">{en.courseName}</h5>
                                        <div className="reg-card-meta">
                                            <span><Icon.Rotate /> Attempt {en.attemptNo}</span>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                {/* AVAILABLE SECTIONS */}
                <section className="widget-box reg-section">
                    <div className="reg-section-head">
                        <h4 className="block-title">
                            <Icon.Layers className="reg-section-icon" /> Available Sections
                            <span className="reg-count-pill">{filteredAvailable.length}</span>
                        </h4>
                        <div className="reg-search-wrap">
                            <Icon.Search className="reg-search-icon" />
                            <input
                                id="sectionSearch"
                                type="text"
                                placeholder="Filter by course code or name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="reg-search-input"
                            />
                        </div>
                    </div>

                    {!semester ? (
                        <EmptyState
                            icon={<Icon.ClockBig />}
                            title="Section availability will appear once a semester is open for registration."
                            hint="Check back once the registrar opens the upcoming semester."
                            onRefresh={handleRefresh}
                            refreshing={refreshing}
                        />
                    ) : filteredAvailable.length === 0 ? (
                        <EmptyState
                            icon={available.length === 0 ? <Icon.ClockBig /> : <Icon.Search />}
                            title={
                                available.length === 0
                                    ? 'No sections are open for registration right now.'
                                    : 'No sections match your search.'
                            }
                            hint={
                                available.length === 0
                                    ? 'Sections are usually opened by the registrar shortly before each semester starts — check back soon.'
                                    : 'Try a different course code or name.'
                            }
                            onRefresh={available.length === 0 ? handleRefresh : undefined}
                            refreshing={refreshing}
                        />
                    ) : (
                        <div className="reg-card-grid">
                            {filteredAvailable.map((s) => {
                                const status = seatStatus(s);
                                return (
                                    <button
                                        type="button"
                                        key={s.sectionID}
                                        className={`reg-card reg-accent-${accentFor(s.courseCode)} ${!s.isEligible ? 'reg-card-locked' : ''}`}
                                        onClick={() => setModalSection(s)}
                                    >
                                        <div className="reg-card-banner">
                                            <span className="reg-card-code">{s.courseCode}</span>
                                            <span className={`reg-status-dot reg-status-${status.tone}`} title={status.label} />
                                        </div>
                                        <div className="reg-card-body">
                                            <h5 className="reg-card-name">{s.courseName}</h5>
                                            <div className="reg-card-meta">
                                                <span><Icon.Hash /> {s.sectionCode}</span>
                                                <span className={`reg-seat-pill reg-seat-${status.tone}`}>{status.label}</span>
                                            </div>
                                            {!s.isEligible && (
                                                <div className="reg-ineligible-note">
                                                    <Icon.Lock /> {s.ineligibilityReason || 'Not eligible'}
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* ---------------- Available-section detail modal ---------------- */}
                {modalSection && (
                    <Modal onClose={() => setModalSection(null)}>
                        <div className={`reg-modal-banner reg-accent-${accentFor(modalSection.courseCode)}`}>
                            <span className="reg-modal-code">{modalSection.courseCode}</span>
                            <h3 className="reg-modal-title">{modalSection.courseName}</h3>
                        </div>
                        <div className="reg-modal-body">
                            <div className="reg-detail-grid">
                                <DetailBlock icon={<Icon.Hash />} label="Section" value={modalSection.sectionCode} />
                                <DetailBlock
                                    icon={<Icon.Users />}
                                    label="Seats"
                                    value={`${modalSection.enrolledCount ?? 0} / ${modalSection.capacity ?? '—'}`}
                                />
                                <DetailBlock
                                    icon={<Icon.ChalkboardUser />}
                                    label="Instructor"
                                    value={modalSection.instructorName ?? modalSection.instructor ?? 'TBA'}
                                />
                                <DetailBlock icon={<Icon.Layers />} label="Credits" value={modalSection.credits ?? '—'} />
                                <DetailBlock
                                    icon={<Icon.Clock />}
                                    label="Class Hours"
                                    value={modalSection.schedule ?? modalSection.classHours ?? 'TBA'}
                                    span
                                />
                            </div>
                            {!modalSection.isEligible && (
                                <div className="reg-alert reg-alert-warning reg-modal-alert">
                                    <Icon.Warning />
                                    {modalSection.ineligibilityReason || 'You are not eligible for this section.'}
                                </div>
                            )}
                        </div>
                        <div className="reg-modal-actions">
                            <span className={`reg-seat-pill reg-seat-${seatStatus(modalSection).tone}`}>
                                {seatStatus(modalSection).label}
                            </span>
                            <button
                                type="button"
                                className="enroll-btn btn-primary"
                                disabled={!modalSection.isEligible || registeringId === modalSection.sectionID}
                                onClick={() => handleRegister(modalSection)}
                            >
                                {registeringId === modalSection.sectionID ? 'Registering...' : 'Register'}
                            </button>
                        </div>
                    </Modal>
                )}

                {/* ---------------- Registered-course detail modal ---------------- */}
                {modalEnrollment && (
                    <Modal onClose={() => setModalEnrollment(null)}>
                        <div
                            className={`reg-modal-banner reg-accent-${accentFor(
                                modalEnrollment.sectionCode || modalEnrollment.courseName
                            )}`}
                        >
                            <span className="reg-modal-code">{modalEnrollment.courseCode || modalEnrollment.sectionCode}</span>
                            <div className="reg-modal-title-row">
                                <h3 className="reg-modal-title">{modalEnrollment.courseName}</h3>
                                {/* Status shown exactly once, here in the header - not repeated in the
                    details grid or as a second badge in the action row below. */}
                                <span className="reg-badge reg-badge-enrolled reg-modal-status">
                                    <Icon.CheckCircle /> {modalEnrollment.status}
                                </span>
                            </div>
                        </div>
                        <div className="reg-modal-body">
                            <div className="reg-detail-grid">
                                <DetailBlock icon={<Icon.Hash />} label="Section" value={modalEnrollment.sectionCode} />
                                <DetailBlock
                                    icon={<Icon.ChalkboardUser />}
                                    label="Instructor"
                                    value={modalEnrollment.instructorName ?? modalEnrollment.instructor ?? 'TBA'}
                                />
                                <DetailBlock
                                    icon={<Icon.Layers />}
                                    label="Credits"
                                    value={Number(modalEnrollment.credits || 0).toFixed(2)}
                                />
                                <DetailBlock icon={<Icon.Clock />} label="Class Hours" value={modalEnrollment.schedule || 'N/A'} />
                                <DetailBlock icon={<Icon.Rotate />} label="Attempt" value={modalEnrollment.attemptNo} span />
                            </div>
                        </div>
                        <div className="reg-modal-actions reg-modal-actions-end">
                            <button type="button" className="enroll-btn btn-danger" disabled={dropping} onClick={handleDrop}>
                                {dropping ? 'Dropping...' : 'Drop Course'}
                            </button>
                        </div>
                    </Modal>
                )}
            </main>
        </>
    );
}

function EmptyState({ icon, title, hint, onRefresh, refreshing }) {
    return (
        <div className="reg-empty-state">
            <div className="reg-empty-icon">{icon}</div>
            <p className="reg-empty-title">{title}</p>
            {hint && <p className="reg-empty-hint">{hint}</p>}
            {onRefresh && (
                <button type="button" className="reg-refresh-btn" onClick={onRefresh} disabled={refreshing}>
                    <Icon.Refresh /> {refreshing ? 'Refreshing...' : 'Refresh'}
                </button>
            )}
        </div>
    );
}

function DetailBlock({ icon, label, value, span }) {
    return (
        <div className={`reg-detail-block ${span ? 'reg-detail-block-span' : ''}`}>
            {icon ? <span className="reg-detail-icon">{icon}</span> : null}
            <div>
                <div className="reg-detail-label">{label}</div>
                <div className="reg-detail-value">{value}</div>
            </div>
        </div>
    );
}

function Modal({ onClose, children }) {
    return (
        <div className="reg-modal-overlay" onClick={onClose}>
            <div className="reg-modal-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="reg-modal-close" onClick={onClose} aria-label="Close">
                    <Icon.Close />
                </button>
                {children}
            </div>
        </div>
    );
}
function TopBar() {
    return (
        <header className="reg-topbar">
            <div className="reg-topbar-left">
                <img src="/assets/tau-logo.png" alt="TAU" className="reg-topbar-logo" />
                <span className="reg-topbar-word">TAU Portal</span>
            </div>
            <span className="reg-topbar-tag">Student Registration</span>
        </header>
    );
}

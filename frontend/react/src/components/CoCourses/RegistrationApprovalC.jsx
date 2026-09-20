import React, { useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../../utils/api';
import './RegistrationApprovalC.css';

// Department Head registration-approval page.
// Layout: courses separated by a header ("CENG213 sections:"), each course's
// sections rendered as clickable cards; clicking a card opens that section's
// roster of pending requests (Accept / Decline / Accept All) plus already
// accepted students (Cancel, to undo a mistaken Accept).
const EMPTY_OVERVIEW = { semesterName: null, registrationOpen: true, registrationCloseDate: null, courses: [] };

export default function RegistrationApprovalC() {
    // CHANGED: the endpoint now returns { semesterName, registrationOpen,
    // registrationOpenDate, registrationCloseDate, courses } instead of a bare
    // course array, so this page can show "Registration has finished for X"
    // once the window closes.
    const [overview, setOverview] = useState(EMPTY_OVERVIEW);
    // Pending drop requests (Stage 3) - a flat list, fetched and refreshed
    // alongside the registration overview above.
    const [withdrawals, setWithdrawals] = useState([]);
    const [loading, setLoading] = useState(true); // only the very first fetch
    const [error, setError] = useState(null);
    const [activeSection, setActiveSection] = useState(null); // { courseID, courseCode, section }
    const [busyId, setBusyId] = useState(null); // enrollmentId or `section-${id}` currently submitting
    const [actionError, setActionError] = useState(null);

    const courses = overview.courses;

    // Refetches the pending-registrations list and re-syncs whatever section
    // panel is currently open to the fresh data.
    //
    // FIX: this used to read `activeSection` directly out of component state
    // inside a useCallback with an empty dependency array. Since the callback's
    // identity never changes, that closure permanently saw `activeSection` at
    // its very first value (null) - so the "keep the open panel in sync" branch
    // below never actually ran again after the initial mount, and the panel
    // kept showing whatever snapshot it had when you first clicked the card,
    // no matter how many times Accept/Decline/Cancel actually succeeded on the
    // server. Using the functional form of setActiveSection reads the LATEST
    // state at call time instead of a stale closure, which fixes that.
    const refresh = useCallback(async () => {
        // Registrations and drop requests are two independent lists on this same
        // page - fetched together so one Accept/Decline click refreshes both.
        const [regRes, wdRes] = await Promise.all([
            apiFetch('/api/instructors/me/department/registrations/pending', { method: 'GET' }),
            apiFetch('/api/instructors/me/department/withdrawals/pending', { method: 'GET' }),
        ]);
        if (!regRes.ok) throw new Error(`Status: ${regRes.status}`);
        if (!wdRes.ok) throw new Error(`Status: ${wdRes.status}`);
        const data = await regRes.json();
        const wdData = await wdRes.json();
        setOverview(data);
        setWithdrawals(wdData.requests || []);

        setActiveSection((prev) => {
            if (!prev) return null;
            const course = data.courses.find((c) => c.courseID === prev.courseID);
            const section = course?.sections.find((s) => s.sectionID === prev.section.sectionID);
            return section ? { courseID: course.courseID, courseCode: course.courseCode, section } : null;
        });
    }, []);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            setError(null);
            try {
                await refresh();
            } catch (err) {
                if (!cancelled) setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const runAction = async (key, url, method = 'POST') => {
        setBusyId(key);
        setActionError(null);
        try {
            const res = await apiFetch(url, { method });
            if (!res.ok) {
                const body = await res.json().catch(() => null);
                throw new Error(body?.message || body?.title || `Status: ${res.status}`);
            }
            // FIX: this used to call the old `load()`, which also flipped `loading`
            // back to true - swapping the ENTIRE page out for a "Loading..."
            // message on every single Accept/Decline/Cancel click. `refresh()`
            // re-fetches without touching `loading`, so the page (and the open
            // panel) just updates in place.
            await refresh();
        } catch (err) {
            setActionError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    const accept = (enrollmentId) =>
        runAction(enrollmentId, `/api/instructors/me/department/registrations/${enrollmentId}/accept`);
    const decline = (enrollmentId) =>
        runAction(enrollmentId, `/api/instructors/me/department/registrations/${enrollmentId}/decline`);
    const cancel = (enrollmentId) =>
        runAction(enrollmentId, `/api/instructors/me/department/registrations/${enrollmentId}/cancel`);
    const acceptAll = (sectionId) =>
        runAction(`section-${sectionId}`, `/api/instructors/me/department/registrations/sections/${sectionId}/accept-all`);

    const acceptWithdrawal = (enrollmentId) =>
        runAction(`wd-${enrollmentId}`, `/api/instructors/me/department/withdrawals/${enrollmentId}/accept`);
    const declineWithdrawal = (enrollmentId) =>
        runAction(`wd-${enrollmentId}`, `/api/instructors/me/department/withdrawals/${enrollmentId}/decline`);

    // Matches the "main-content dash-page" / "dash-header" chrome every other
    // Dept Head page (SectionManagementC, StudentManagementC, ...) uses, so this
    // page looks like it belongs with the rest instead of a bare unstyled div.
    if (loading) {
        return (
            <main className="main-content dash-page">
                <p className="dash-muted-text">Loading pending registrations and drop requests...</p>
            </main>
        );
    }

    if (error) {
        return (
            <main className="main-content dash-page">
                <p className="dash-error-text">Couldn't load registrations: {error}</p>
            </main>
        );
    }

    return (
        <main className="main-content dash-page reg-approval">
            <header className="dash-header">
                <h2 className="dash-title">
                    <i className="fa-solid fa-clipboard-check dash-title-icon"></i>
                    Registration Approval
                </h2>
                <p className="dash-subtitle">
                    Students registered during the open window, grouped by course and section. Accept or
                    decline each request, or Accept All to fill a section from its oldest pending requests.
                    Only accepted students count against a section's capacity. Drop requests submitted during
                    the same window are listed separately below.
                </p>
            </header>

            {actionError && (
                <p className="reg-approval__error">{actionError}</p>
            )}

            {/* --- Drop requests (Stage 3) --- */}
            <h3 className="reg-approval__section-title">Drop Requests</h3>
            {withdrawals.length === 0 ? (
                <p className="reg-approval__empty">No pending drop requests right now.</p>
            ) : (
                <table className="enroll-table reg-approval__withdrawal-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
                            <th style={{ padding: '10px' }}>Course</th>
                            <th style={{ padding: '10px' }}>Student No.</th>
                            <th style={{ padding: '10px' }}>Name</th>
                            <th style={{ padding: '10px' }}>Email</th>
                            <th style={{ padding: '10px' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {withdrawals.map((w) => (
                            <tr key={w.enrollmentId} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '10px' }}>{w.courseCode} - {w.sectionCode}</td>
                                <td style={{ padding: '10px' }}>{w.studentNumber}</td>
                                <td style={{ padding: '10px' }}><strong>{w.studentFirstName} {w.studentLastName}</strong></td>
                                <td style={{ padding: '10px', fontSize: '0.85rem' }}>{w.studentEmail || '-'}</td>
                                <td style={{ padding: '10px' }}>
                                    <button
                                        type="button"
                                        className="reg-approval__btn reg-approval__btn--accept"
                                        disabled={busyId === `wd-${w.enrollmentId}`}
                                        onClick={() => acceptWithdrawal(w.enrollmentId)}
                                        title="Accept - the student is dropped from this section."
                                    >
                                        Accept
                                    </button>
                                    <button
                                        type="button"
                                        className="reg-approval__btn reg-approval__btn--decline"
                                        disabled={busyId === `wd-${w.enrollmentId}`}
                                        onClick={() => declineWithdrawal(w.enrollmentId)}
                                        title="Decline - the student stays enrolled, nothing changes for them."
                                    >
                                        Decline
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <hr className="reg-approval__divider" />

            {/* --- Registrations --- */}
            <h3 className="reg-approval__section-title">Course Registrations</h3>

            {!overview.registrationOpen && (
                <p className="reg-approval__finished">
                    Registration has finished{overview.semesterName ? ` for ${overview.semesterName}` : ''}.
                    {courses.length > 0 ? ' Any requests still pending below can still be resolved.' : ''}
                </p>
            )}

            {courses.length === 0 && overview.registrationOpen && (
                <p className="reg-approval__empty">No pending registrations right now.</p>
            )}

            {courses.map((course) => (
                <div key={course.courseID} className="reg-approval__course">
                    <h3 className="reg-approval__course-header">{course.courseCode} sections:</h3>
                    <div className="reg-approval__cards">
                        {course.sections.map((section) => (
                            <button
                                key={section.sectionID}
                                type="button"
                                className={
                                    'reg-approval__card' +
                                    (activeSection?.section.sectionID === section.sectionID ? ' reg-approval__card--active' : '')
                                }
                                onClick={() =>
                                    setActiveSection({ courseID: course.courseID, courseCode: course.courseCode, section })
                                }
                            >
                                <div className="reg-approval__card-title">{section.sectionCode}</div>
                                <div className="reg-approval__card-sub">
                                    {section.acceptedCount}/{section.capacity} accepted
                                </div>
                                <div className="reg-approval__card-badge">
                                    {section.pendingStudents.length} pending
                                </div>
                            </button>
                        ))}
                    </div>
                    <hr className="reg-approval__divider" />
                </div>
            ))}

            {activeSection && (
                <SectionReviewPanel
                    courseCode={activeSection.courseCode}
                    section={activeSection.section}
                    busyId={busyId}
                    onAccept={accept}
                    onDecline={decline}
                    onCancel={cancel}
                    onAcceptAll={acceptAll}
                    onClose={() => setActiveSection(null)}
                />
            )}
        </main>
    );
}

function SectionReviewPanel({ courseCode, section, busyId, onAccept, onDecline, onCancel, onAcceptAll, onClose }) {
    const remaining = Math.max(0, section.capacity - section.acceptedCount);

    return (
        <div className="reg-approval__panel">
            <div className="reg-approval__panel-header">
                <h3>
                    {courseCode} - {section.sectionCode}
                </h3>
                <button type="button" className="reg-approval__close" onClick={onClose}>Close</button>
            </div>

            <p className="reg-approval__panel-sub">
                {section.acceptedCount}/{section.capacity} seats filled - {remaining} remaining -{' '}
                {section.pendingStudents.length} pending request(s)
            </p>

            <div className="reg-approval__panel-actions">
                <button
                    type="button"
                    className="reg-approval__btn reg-approval__btn--accept-all"
                    disabled={busyId === `section-${section.sectionID}` || section.pendingStudents.length === 0}
                    onClick={() => onAcceptAll(section.sectionID)}
                >
                    {busyId === `section-${section.sectionID}` ? 'Accepting...' : 'Accept All'}
                </button>
            </div>

            <h4>Pending</h4>
            {section.pendingStudents.length === 0 ? (
                <p className="reg-approval__empty">No pending requests for this section.</p>
            ) : (
                <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
                            <th style={{ padding: '10px' }}>Student No.</th>
                            <th style={{ padding: '10px' }}>Name</th>
                            <th style={{ padding: '10px' }}>Email</th>
                            <th style={{ padding: '10px' }}>CGPA</th>
                            <th style={{ padding: '10px' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {section.pendingStudents.map((s) => (
                            <tr key={s.enrollmentId} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '10px' }}>{s.studentNumber}</td>
                                <td style={{ padding: '10px' }}><strong>{s.studentFirstName} {s.studentLastName}</strong></td>
                                <td style={{ padding: '10px', fontSize: '0.85rem' }}>{s.studentEmail || '-'}</td>
                                <td style={{ padding: '10px' }}>{s.studentCGPA ?? '-'}</td>
                                <td style={{ padding: '10px' }}>
                                    <button
                                        type="button"
                                        className="reg-approval__btn reg-approval__btn--accept"
                                        disabled={busyId === s.enrollmentId}
                                        onClick={() => onAccept(s.enrollmentId)}
                                    >
                                        Accept
                                    </button>
                                    <button
                                        type="button"
                                        className="reg-approval__btn reg-approval__btn--decline"
                                        disabled={busyId === s.enrollmentId}
                                        onClick={() => onDecline(s.enrollmentId)}
                                    >
                                        Decline
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <h4>Already Accepted</h4>
            {section.acceptedStudents.length === 0 ? (
                <p className="reg-approval__empty">No one has been accepted into this section yet.</p>
            ) : (
                <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
                            <th style={{ padding: '10px' }}>Student No.</th>
                            <th style={{ padding: '10px' }}>Name</th>
                            <th style={{ padding: '10px' }}>Email</th>
                            <th style={{ padding: '10px' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {section.acceptedStudents.map((s) => (
                            <tr key={s.enrollmentId} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '10px' }}>{s.studentNumber}</td>
                                <td style={{ padding: '10px' }}><strong>{s.studentFirstName} {s.studentLastName}</strong></td>
                                <td style={{ padding: '10px', fontSize: '0.85rem' }}>{s.studentEmail || '-'}</td>
                                <td style={{ padding: '10px' }}>
                                    <button
                                        type="button"
                                        className="reg-approval__btn reg-approval__btn--cancel"
                                        disabled={busyId === s.enrollmentId}
                                        onClick={() => onCancel(s.enrollmentId)}
                                        title="Undo this acceptance (e.g. accepted by mistake) - returns them to pending."
                                    >
                                        Cancel
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}
import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';

export default function StudentsViewC({ courseData }) {
    const sectionId = courseData?.id ?? courseData?.ID;

    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [showDropped, setShowDropped] = useState(false);
    const [dropped, setDropped] = useState([]);
    const [droppedLoading, setDroppedLoading] = useState(false);
    const [droppedError, setDroppedError] = useState(null);
    const [droppedLoaded, setDroppedLoaded] = useState(false);

    useEffect(() => {
        if (!sectionId) {
            setLoading(false);
            return;
        }
        let cancelled = false;

        const load = async () => {
            try {
                const res = await apiFetch(`/api/instructors/me/my-courses/${sectionId}/students`, { method: 'GET' });
                if (!res.ok) throw new Error(`Status: ${res.status}`);
                const data = await res.json();
                if (!cancelled) setStudents(data);
            } catch (err) {
                if (!cancelled) setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [sectionId]);

    const toggleDropped = async () => {
        const next = !showDropped;
        setShowDropped(next);

        if (next && !droppedLoaded && sectionId) {
            setDroppedLoading(true);
            setDroppedError(null);
            try {
                const res = await apiFetch(`/api/instructors/me/my-courses/${sectionId}/dropped-students`, { method: 'GET' });
                if (!res.ok) throw new Error(`Status: ${res.status}`);
                const data = await res.json();
                setDropped(data);
                setDroppedLoaded(true);
            } catch (err) {
                setDroppedError(err.message);
            } finally {
                setDroppedLoading(false);
            }
        }
    };

    return (
        <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3>Enrolled Students</h3>
                <button
                    type="button"
                    onClick={toggleDropped}
                    style={{
                        fontSize: '0.8rem',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid #ccc',
                        background: showDropped ? '#f3f4f6' : '#fff',
                        cursor: 'pointer'
                    }}
                >
                    {showDropped ? 'Hide' : 'Show'} Dropped / Withdrawn
                </button>
            </div>
            <p style={{ marginTop: '8px', marginBottom: '16px', fontSize: '0.85rem', color: '#666' }}>
                List of active students registered in this section.
            </p>

            {loading && <p>Loading...</p>}
            {error && <p style={{ color: 'red' }}>Couldn't load students: {error}</p>}

            {!loading && !error && (
                students.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: '#888' }}>No students enrolled yet.</p>
                ) : (
                    <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
                                <th style={{ padding: '10px' }}>Student No.</th>
                                <th style={{ padding: '10px' }}>Name</th>
                                <th style={{ padding: '10px' }}>Email</th>
                                <th style={{ padding: '10px' }}>CGPA</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((s) => (
                                <tr key={s.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '10px' }}>{s.studentNumber}</td>
                                    <td style={{ padding: '10px' }}><strong>{s.firstName} {s.lastName}</strong></td>
                                    <td style={{ padding: '10px', fontSize: '0.85rem' }}>{s.universityEmail || s.personalEmail || '-'}</td>
                                    <td style={{ padding: '10px' }}>{s.currentCGPA ?? '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )
            )}

            {showDropped && (
                <div style={{ marginTop: '24px' }}>
                    <h4>Dropped / Withdrawn</h4>
                    <p style={{ marginTop: '4px', marginBottom: '12px', fontSize: '0.8rem', color: '#888' }}>
                        Frozen - these students are no longer active in this section and cannot re-register into it this semester.
                    </p>

                    {droppedLoading && <p>Loading...</p>}
                    {droppedError && <p style={{ color: 'red' }}>Couldn't load dropped students: {droppedError}</p>}

                    {!droppedLoading && !droppedError && (
                        dropped.length === 0 ? (
                            <p style={{ fontSize: '0.85rem', color: '#888' }}>No students have dropped or withdrawn from this section.</p>
                        ) : (
                            <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
                                        <th style={{ padding: '10px' }}>Student No.</th>
                                        <th style={{ padding: '10px' }}>Name</th>
                                        <th style={{ padding: '10px' }}>Email</th>
                                        <th style={{ padding: '10px' }}>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dropped.map((s) => (
                                        <tr key={s.enrollmentId} style={{ borderBottom: '1px solid #eee', opacity: 0.75 }}>
                                            <td style={{ padding: '10px' }}>{s.studentNumber}</td>
                                            <td style={{ padding: '10px' }}><strong>{s.firstName} {s.lastName}</strong></td>
                                            <td style={{ padding: '10px', fontSize: '0.85rem' }}>{s.email || '-'}</td>
                                            <td style={{ padding: '10px' }}>{s.status}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )
                    )}
                </div>
            )}
        </section>
    );
}

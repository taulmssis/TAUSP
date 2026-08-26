import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';

export default function StudentsViewC({ courseData }) {
  const sectionId = courseData?.id ?? courseData?.ID;

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  return (
    <section>
      <h3>Enrolled Students</h3>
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
    </section>
  );
}

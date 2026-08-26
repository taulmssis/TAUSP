import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

export default function AcademicRecordPage() {
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const meRes = await apiFetch('/api/students/me/profile', { method: 'GET' });
        if (!meRes.ok) throw new Error(`Status: ${meRes.status}`);
        const me = await meRes.json();

        const trRes = await apiFetch(`/api/students/${me.id}/transcript`, { method: 'GET' });
        if (!trRes.ok) throw new Error(`Status: ${trRes.status}`);
        setTranscript(await trRes.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <main className="content academic-record-content"><p>Loading...</p></main>;
  if (error) return <main className="content academic-record-content"><p style={{ color: 'red' }}>Couldn't load transcript: {error}</p></main>;

  const semesters = transcript.semesters;
  const cgpa = transcript.cumulativeGpa;
  const earnedMetuCredits = semesters.flatMap((s) => s.courses).reduce((sum, c) => sum + c.tauCredits, 0);
  const earnedEctsCredits = semesters.flatMap((s) => s.courses).reduce((sum, c) => sum + c.ectsCredits, 0);
  const targetMetuCredits = 138.0;
  const progressPercent = Math.min(100, Math.round((earnedMetuCredits / targetMetuCredits) * 100));

  return (
    <main className="content academic-record-content">
      {/* Overview & Summary Section */}
      <section className="widget-box">
        <div className="academic-record-header">
          <h3 className="enroll-title">Academic Record</h3>
          <a 
            href="https://catalog.metu.edu.tr/program.php?fac_prog=575" 
            target="_blank" 
            rel="noreferrer" 
            className="curriculum-link-btn"
          >
            <i className="fa-solid fa-arrow-up-right-from-square"></i> View Curriculum Catalog
          </a>
        </div>

        {/* SINGLE PROGRESS BAR */}
        <div style={{ marginTop: '12px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.88rem' }}>
            <span style={{ fontWeight: '600', color: '#555' }}>Degree Progress</span>
            <span style={{ fontWeight: '700', color: '#ba122b' }}>{progressPercent}%</span>
          </div>
          <div style={{ width: '100%', height: '10px', background: '#e0e0e0', borderRadius: '6px', overflow: 'hidden' }}>
            <div 
              style={{ 
                width: `${progressPercent}%`, 
                height: '100%', 
                background: '#ba122b', 
                borderRadius: '6px',
                transition: 'width 0.4s ease'
              }}
            ></div>
          </div>
        </div>

        {/* SUMMARY META METRICS */}
        <dl className="profile-meta record-meta">
          <div><dt>Cumulative GPA:</dt><dd>{cgpa != null ? cgpa.toFixed(2) : '—'}</dd></div>
          <div><dt>Completed METU Credits:</dt><dd>{earnedMetuCredits.toFixed(2)} Cr</dd></div>
          <div><dt>Completed ECTS Credits:</dt><dd>{earnedEctsCredits.toFixed(2)} ECTS</dd></div>
        </dl>
      </section>

      {/* Transcript / Semester History */}
      <section className="widget-box">
        <h4 className="block-title">Transcript History</h4>

        {semesters.map((sem) => (
          <div key={sem.semesterId} className="semester-block">
            <div className="semester-header">
              <h5>{sem.semesterName}</h5>
              <div className="semester-stats">
                <span><strong>GPA:</strong> {sem.semesterGPA.toFixed(2)}</span>
              </div>
            </div>

            <div className="table-responsive">
              <table className="enroll-table">
                <thead>
                  <tr>
                    <th>Course Code</th>
                    <th>Course Name</th>
                    <th>METU Credit</th>
                    <th>ECTS</th>
                    <th>Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {sem.courses.map((course) => (
                    <tr key={course.courseCode}>
                      <td>{course.courseCode}</td>
                      <td>{course.courseName}</td>
                      <td>{course.tauCredits}</td>
                      <td>{course.ectsCredits}</td>
                      <td><strong>{course.letterGrade}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
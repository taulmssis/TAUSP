import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';

// Real per-course view for a student's enrollment, replacing the old hardcoded
// "Example1Page" scaffold. Pulls the course header from the enrollment endpoint, its
// assessments/assignments from the section, grades from the student's own grades
// endpoint, and course materials from the section materials endpoint - all endpoints
// that already existed and were simply never wired to a real page.
export default function CourseDetailPage() {
  const { enrollmentId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'grades' ? 'grades' : 'assignments');
  const [course, setCourse] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [grades, setGrades] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const courseRes = await apiFetch(`/api/students/me/dashboard/courses/${enrollmentId}`, { method: 'GET' });
        if (!courseRes.ok) throw new Error(`Status: ${courseRes.status}`);
        const courseData = await courseRes.json();
        if (cancelled) return;
        setCourse(courseData);

        const sectionId = courseData.sectionID ?? courseData.sectionId;

        const [assessRes, gradesRes, materialsRes] = await Promise.all([
          sectionId ? apiFetch(`/api/assessments/section/${sectionId}`, { method: 'GET' }) : Promise.resolve(null),
          apiFetch(`/api/students/me/dashboard/courses/${enrollmentId}/grades`, { method: 'GET' }),
          sectionId ? apiFetch(`/api/sections/${sectionId}/materials`, { method: 'GET' }) : Promise.resolve(null),
        ]);

        if (cancelled) return;

        if (assessRes && assessRes.ok) {
          setAssessments(await assessRes.json());
        }
        if (gradesRes && gradesRes.ok) {
          setGrades(await gradesRes.json());
        }
        if (materialsRes && materialsRes.ok) {
          setMaterials(await materialsRes.json());
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (enrollmentId) load();
    return () => {
      cancelled = true;
    };
  }, [enrollmentId]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'grades' ? { tab: 'grades' } : {});
  };

  if (loading) {
    return (
      <main className="main-content" style={{ padding: '20px 0', width: '100%' }}>
        <p>Loading course...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-content" style={{ padding: '20px 0', width: '100%' }}>
        <p style={{ color: 'red' }}>Couldn't load this course: {error}</p>
        <button className="btn-moodle-sec" onClick={() => navigate('/my-courses')}>← Back to Courses</button>
      </main>
    );
  }

  const courseName = course?.courseName || 'Course';
  const sectionCode = course?.sectionCode;
  const resultsByAssessment = new Map(
    (grades?.assessmentResults || []).map((r) => [r.assessmentId, r.score])
  );

  return (
    <main className="main-content" style={{ padding: '20px 0', width: '100%' }}>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '700', color: '#111', margin: '0 0 6px 0' }}>
          {courseName}{sectionCode ? ` (${sectionCode})` : ''}
        </h1>
        <nav style={{ fontSize: '0.85rem', color: '#a01220' }}>
          <span style={{ cursor: 'pointer' }} onClick={() => navigate('/dashboard')}>Dashboard</span> /{' '}
          <span style={{ cursor: 'pointer' }} onClick={() => navigate('/my-courses')}>My courses</span> /{' '}
          <span style={{ color: '#555' }}>{courseName}</span>
        </nav>
      </div>

      <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid #e0e0e0', marginBottom: '20px' }}>
        {['assignments', 'grades', 'materials'].map((tab) => (
          <button
            key={tab}
            onClick={() => switchTab(tab)}
            style={{
              padding: '10px 16px',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid #a01220' : '2px solid transparent',
              background: 'none',
              fontWeight: activeTab === tab ? '700' : '500',
              color: activeTab === tab ? '#a01220' : '#555',
              cursor: 'pointer',
              textTransform: 'capitalize',
              fontSize: '0.9rem',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'assignments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {assessments.length === 0 ? (
            <p style={{ color: '#888' }}>No assignments or exams have been posted for this course yet.</p>
          ) : (
            assessments.map((a) => {
              const isAssignment = a.type === 'Assignment';
              const when = isAssignment ? a.scheduledEnd : a.scheduledStart;
              return (
                <div
                  key={a.assessmentId}
                  style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: '#333' }}>
                      {isAssignment ? (
                        <a
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/courses/${enrollmentId}/assignments/${a.assessmentId}`);
                          }}
                          style={{ color: '#a01220', textDecoration: 'none' }}
                        >
                          {a.title}
                        </a>
                      ) : (
                        a.title
                      )}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#888' }}>
                      {a.type} · Weight {Math.round(a.weight * 100)}%
                    </div>
                  </div>
                  {when && (
                    <span style={{ fontSize: '0.78rem', background: '#fef3c7', color: '#92400e', padding: '4px 8px', borderRadius: '4px' }}>
                      {isAssignment ? 'Due' : 'Scheduled'}: {new Date(when).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'grades' && (
        <div>
          <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
                <th style={{ padding: '10px' }}>Assessment</th>
                <th style={{ padding: '10px' }}>Weight</th>
                <th style={{ padding: '10px' }}>Score</th>
              </tr>
            </thead>
            <tbody>
              {assessments.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ padding: '16px', textAlign: 'center', color: '#888' }}>
                    No assessments yet.
                  </td>
                </tr>
              ) : (
                assessments.map((a) => (
                  <tr key={a.assessmentId} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '10px' }}>{a.title}</td>
                    <td style={{ padding: '10px' }}>{Math.round(a.weight * 100)}%</td>
                    <td style={{ padding: '10px' }}>
                      {resultsByAssessment.has(a.assessmentId) ? resultsByAssessment.get(a.assessmentId) : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <p style={{ marginTop: '14px', fontWeight: 600 }}>
            Final Letter Grade: {grades?.finalLetterGrade || 'Not yet submitted'}
          </p>
        </div>
      )}

      {activeTab === 'materials' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {materials.length === 0 ? (
            <p style={{ color: '#888' }}>No materials posted for this course yet.</p>
          ) : (
            materials.map((m) => (
              <a
                key={m.id}
                href={m.materialUrl}
                target="_blank"
                rel="noreferrer"
                style={{ background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '14px', display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: '#333' }}
              >
                <i className="fa-solid fa-file-lines" style={{ color: '#a01220' }}></i>
                {m.title}
              </a>
            ))
          )}
        </div>
      )}
    </main>
  );
}

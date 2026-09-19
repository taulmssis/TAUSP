import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import '../pages/DashboardPage.css';

export default function StudentManagementC() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // ?q= comes from the topbar search ("Students" results) and prefills the box;
  // the effect below keeps it in sync if the topbar search is used while already here.
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const [searchQuery, setSearchQuery] = useState(urlQuery);

  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery]);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState('ALL');
  // Which students' Enrolled Sections cell is showing every section instead
  // of the collapsed preview - a student in many sections used to dump every
  // pill inline in one cell, which wasn't readable.
  const [expandedRows, setExpandedRows] = useState(new Set());
  const SECTIONS_PREVIEW_COUNT = 2;

  const toggleExpandRow = (id) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Fetch department students from backend
  const fetchDepartmentStudents = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await apiFetch('/api/instructors/me/department/students');
      if (!res.ok) {
        throw new Error(`Failed to load department students (${res.status})`);
      }
      const data = await res.json();
      const rawList = Array.isArray(data) ? data : (data?.data || []);

      // Normalize backend payload for consistent rendering
      const normalized = rawList.map((st, idx) => {
        const id = String(st.studentId || st.id || st.ID || idx);
        const name = st.name || st.fullName || st.studentName || `${st.firstName || ''} ${st.lastName || ''}`.trim() || 'N/A';
        const year = st.year || st.academicYear || st.Year || 'N/A';
        const gpa = st.currentCGPA ?? 'N/A';
        const advisor = st.advisor || st.advisorName || st.Advisor || 'Unassigned';

        // Real field names from StudentDetailsDto.EnrolledSections (sectionID/
        // courseCode/sectionCode) - the older st.sections/st.Sections fallbacks
        // are kept in case an older cached response ever comes through, but the
        // backend never actually sent those.
        const rawSections = st.enrolledSections || st.sections || st.Sections || [];
        const sections = rawSections.map((sec) => ({
          id: sec.sectionID ?? sec.sectionId ?? sec.id,
          course: sec.courseCode || sec.course || sec.CourseCode || 'CNGB',
          sec: sec.sectionCode || sec.sec || sec.SectionCode || '01'
        }));

        return { id, name, year, gpa, advisor, sections };
      });

      setStudents(normalized);
    } catch (err) {
      console.error('Error fetching department students:', err);
      setError(err.message || 'Error fetching department students.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDepartmentStudents();
  }, [fetchDepartmentStudents]);

  // Dynamically extract unique courses for the dropdown filter
  const availableCourses = useMemo(() => {
    const courseSet = new Set();
    students.forEach((st) => {
      st.sections.forEach((s) => {
        if (s.course) courseSet.add(s.course);
      });
    });
    return Array.from(courseSet);
  }, [students]);

  // Filter students by query string & selected course
  const filteredStudents = useMemo(() => {
    return students.filter((st) => {
      const matchesSearch =
        st.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        st.id.includes(searchQuery);
      const matchesCourse =
        selectedCourseFilter === 'ALL' ||
        st.sections.some((s) => s.course === selectedCourseFilter);
      return matchesSearch && matchesCourse;
    });
  }, [students, searchQuery, selectedCourseFilter]);

  return (
    <main className="main-content dash-page">
      <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.86rem; }
        .db-table th, .db-table td { padding: 12px 16px; border-bottom: 1px solid var(--border-color); }
        .db-table th { background: var(--sidebar-bg); color: var(--text-muted); font-weight: 700; text-transform: uppercase; font-size: 0.72rem; letter-spacing: 0.05em; }
        .db-table tbody tr:hover { background: var(--sidebar-bg); }
        .db-input { padding: 8px 12px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 0.86rem; outline: none; background: var(--card-bg); color: var(--text-main); }
        .db-input:focus { border-color: var(--topbar-bg); }
        .db-refresh-btn { cursor: pointer; background: var(--card-bg); font-weight: 600; color: var(--text-main); }
        .db-refresh-btn:hover { background: var(--sidebar-bg); }
        .sec-pill { background: var(--sidebar-bg); color: var(--text-main); padding: 2px 9px; border-radius: 999px; font-size: 0.74rem; font-weight: 600; display: inline-block; margin: 2px 4px 2px 0; }
        .sec-more-btn { background: none; border: none; padding: 0; margin: 2px 0; color: var(--topbar-bg); font-size: 0.74rem; font-weight: 700; cursor: pointer; text-decoration: underline; }
      `}</style>

      <header className="dash-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 className="dash-title">
            <i className="fa-solid fa-users dash-title-icon"></i>
            Student Roster Database
          </h2>
          <p className="dash-subtitle">Department view for student registrations, section enrollments, and academic standings.</p>
        </div>
        <button
          type="button"
          onClick={fetchDepartmentStudents}
          className="db-input db-refresh-btn"
        >
          <i className="fa-solid fa-rotate" style={{ marginRight: '6px' }}></i>
          Refresh Data
        </button>
      </header>

      <section className="dash-widget-box dash-section">
        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search by student name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="db-input"
            style={{ width: '320px', maxWidth: '100%' }}
          />
          <select
            value={selectedCourseFilter}
            onChange={(e) => setSelectedCourseFilter(e.target.value)}
            className="db-input"
          >
            <option value="ALL">All Courses</option>
            {availableCourses.map((courseCode) => (
              <option key={courseCode} value={courseCode}>
                {courseCode}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="dash-muted-text">Loading department students...</p>
        ) : error ? (
          <p className="dash-error-text">{error}</p>
        ) : filteredStudents.length === 0 ? (
          <div className="dash-empty-state">
            <p className="dash-empty-title">No student records matched your query.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="db-table">
              <thead>
                <tr>
                  <th>Student Details</th>
                  <th>Year</th>
                  <th>GPA</th>
                  <th>Academic Advisor</th>
                  <th>Enrolled Sections</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((st) => (
                  <tr key={st.id}>
                    <td>
                      <strong style={{ color: 'var(--text-main)' }}>{st.name}</strong>
                      <div className="dash-muted-text" style={{ fontSize: '0.76rem' }}>ID: {st.id}</div>
                    </td>
                    <td>{st.year}</td>
                    <td>
                      <strong style={{ color: !isNaN(parseFloat(st.gpa)) && parseFloat(st.gpa) < 2.5 ? '#d9534f' : 'var(--text-main)' }}>
                        {st.gpa}
                      </strong>
                    </td>
                    <td>{st.advisor}</td>
                    <td>
                      {st.sections.length === 0 ? (
                        <span className="dash-muted-text" style={{ fontSize: '0.76rem' }}>No active sections</span>
                      ) : (
                        <>
                          {(expandedRows.has(st.id) ? st.sections : st.sections.slice(0, SECTIONS_PREVIEW_COUNT)).map((s, idx) => (
                            <span key={s.id ?? idx} className="sec-pill">
                              {s.course} (Sec {s.sec})
                            </span>
                          ))}
                          {st.sections.length > SECTIONS_PREVIEW_COUNT && (
                            <button
                              type="button"
                              className="sec-more-btn"
                              onClick={() => toggleExpandRow(st.id)}
                            >
                              {expandedRows.has(st.id)
                                ? 'Show less'
                                : `+${st.sections.length - SECTIONS_PREVIEW_COUNT} more`}
                            </button>
                          )}
                        </>
                      )}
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

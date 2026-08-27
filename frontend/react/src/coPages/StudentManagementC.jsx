import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { apiFetch } from '../utils/api';

export default function StudentManagementC() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseFilter, setSelectedCourseFilter] = useState('ALL');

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
        const gpa = st.currentCGPA ?? st.gpa ?? st.GPA ?? st.cgpa ?? 'N/A';
        const advisor = st.advisor || st.advisorName || st.Advisor || 'Unassigned';
        
        // Ensure sections array structure is uniform
        const rawSections = st.sections || st.enrolledSections || st.Sections || [];
        const sections = rawSections.map((sec) => ({
          course: sec.course || sec.courseCode || sec.CourseCode || 'CNGB',
          sec: sec.sec || sec.sectionNumber || sec.SectionNumber || sec.sectionCode || '01'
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
    <div style={{ padding: '24px', flex: 1, backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 12px 16px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.5px; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 6px; font-size: 0.88rem; outline: none; }
        .db-input:focus { border-color: #7b2cbf; }
        .sec-pill { background: #e9ecef; color: #343a40; padding: 2px 8px; border-radius: 4px; font-size: 0.78rem; font-weight: 500; display: inline-block; margin-right: 4px; }
      `}</style>

      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#212529', fontWeight: 600 }}>
            Student Roster Database
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#6c757d' }}>
            Department view for student registrations, section enrollments, and academic standings.
          </p>
        </div>
        <button
          onClick={fetchDepartmentStudents}
          className="db-input"
          style={{ cursor: 'pointer', background: '#fff', fontWeight: 500 }}
        >
          Refresh Data
        </button>
      </div>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <input
          type="text"
          placeholder="Search by student name or ID..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="db-input"
          style={{ width: '320px' }}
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

      <div style={{ background: '#fff', borderRadius: '8px', border: '1px solid #dee2e6', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#6c757d' }}>
            Loading department students...
          </div>
        ) : error ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#d9534f' }}>
            {error}
          </div>
        ) : (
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
                    <strong style={{ color: '#212529' }}>{st.name}</strong>
                    <div style={{ fontSize: '0.78rem', color: '#6c757d' }}>ID: {st.id}</div>
                  </td>
                  <td>{st.year}</td>
                  <td>
                    <strong style={{ color: !isNaN(parseFloat(st.gpa)) && parseFloat(st.gpa) < 2.5 ? '#d9534f' : '#212529' }}>
                      {st.gpa}
                    </strong>
                  </td>
                  <td>{st.advisor}</td>
                  <td>
                    {st.sections.length > 0 ? (
                      st.sections.map((s, idx) => (
                        <span key={idx} className="sec-pill">
                          {s.course} (Sec {s.sec})
                        </span>
                      ))
                    ) : (
                      <span style={{ color: '#aaa', fontSize: '0.78rem' }}>No active sections</span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '24px' }}>
                    No student records matched your query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

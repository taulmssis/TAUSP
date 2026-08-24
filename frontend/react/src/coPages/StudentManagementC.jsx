import React, { useState } from 'react';

const DEPARTMENT_STUDENTS = [
  { id: '20230101', name: 'Aytaj Mammadova', department: 'Computer Engineering', year: 'Year 2', gpa: '3.82', advisor: 'Prof. Dr. Saul Goodman', sections: [{ course: 'CNGB 111', sec: '01' }, { course: 'CNGB 213', sec: '01' }] },
  { id: '20230102', name: 'Hasanbey Aliyev', department: 'Computer Engineering', year: 'Year 2', gpa: '3.65', advisor: 'Prof. Dr. Saul Goodman', sections: [{ course: 'CNGB 111', sec: '02' }, { course: 'CNGB 310', sec: '01' }] },
  { id: '20220305', name: 'Elvin Ismayilov', department: 'Computer Engineering', year: 'Year 3', gpa: '2.40', advisor: 'Dr. Sarah Johnson', sections: [{ course: 'CNGB 213', sec: '01' }] },
  { id: '20240012', name: 'Leyla Rahimli', department: 'Computer Engineering', year: 'Year 1', gpa: '3.90', advisor: 'Dr. Michael Brown', sections: [{ course: 'CNGB 111', sec: '01' }] },
];

export default function StudentManagementC() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseFilter, setSelectedCourseFilter] = useState('ALL');

  const filteredStudents = DEPARTMENT_STUDENTS.filter((st) => {
    const matchesSearch =
      st.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      st.id.includes(searchQuery);
    const matchesCourse =
      selectedCourseFilter === 'ALL' ||
      st.sections.some((s) => s.course === selectedCourseFilter);
    return matchesSearch && matchesCourse;
  });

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

      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#212529', fontWeight: 600 }}>
          Student Roster Database
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#6c757d' }}>
          Department view for student registrations, section enrollments, and academic standings.
        </p>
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
          <option value="CNGB 111">CNGB 111</option>
          <option value="CNGB 213">CNGB 213</option>
          <option value="CNGB 310">CNGB 310</option>
        </select>
      </div>

      <div style={{ background: '#fff', borderRadius: '8px', border: '1px solid #dee2e6', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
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
                <td><strong style={{ color: parseFloat(st.gpa) < 2.5 ? '#d9534f' : '#212529' }}>{st.gpa}</strong></td>
                <td>{st.advisor}</td>
                <td>
                  {st.sections.map((s, idx) => (
                    <span key={idx} className="sec-pill">
                      {s.course} (Sec {s.sec})
                    </span>
                  ))}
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
      </div>
    </div>
  );
}
import React, { useState } from 'react';

const ALL_STUDENTS = [
  { id: '20230101', name: 'Aytaj Mammadova', department: 'Computer Engineering', year: 'Year 2' },
  { id: '20230102', name: 'Hasanbey Aliyev', department: 'Computer Engineering', year: 'Year 2' },
  { id: '20220305', name: 'Elvin Ismayilov', department: 'Computer Engineering', year: 'Year 3' },
  { id: '20240012', name: 'Leyla Rahimli', department: 'Computer Engineering', year: 'Year 1' },
];

export default function StudentManagementA() {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStudents = ALL_STUDENTS.filter(
    (st) =>
      st.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      st.id.includes(searchQuery)
  );

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
      `}</style>

      <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem', color: '#212529' }}>Student Management</h2>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        University-wide student roster (read-only).
      </p>

      <input
        type="text"
        placeholder="Search by name or ID..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="db-input"
        style={{ width: '280px', marginBottom: '16px' }}
      />

      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Year</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((st) => (
              <tr key={st.id}>
                <td>{st.id}</td>
                <td>{st.name}</td>
                <td>{st.department}</td>
                <td>{st.year}</td>
              </tr>
            ))}
            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No students matched your query.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

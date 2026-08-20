import React, { useState, useEffect } from 'react';

export default function StudentManagementC({ setActivePage }) {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');

    fetch('/api/coordinator/students', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
      .then((res) => res.json())
      .then((data) => {
        setStudents(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching students:', err);
        setLoading(false);
      });
  }, []);

  const filteredStudents = students.filter((s) =>
    `${s.firstName} ${s.lastName} ${s.studentId}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) return <div className="page"><p>Yüklənir...</p></div>;

  return (
    <div className="page student-management">
      <h1>Department Student Management</h1>

      <div className="controls-bar" style={{ marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Search by name or student ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '8px 12px', width: '300px' }}
        />
      </div>

      <table className="student-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Semester</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredStudents.map((st) => (
            <tr key={st.id} style={{ borderBottom: '1px solid #eee' }}>
              <td>{st.studentId || st.id}</td>
              <td>{st.firstName} {st.lastName}</td>
              <td>{st.email}</td>
              <td>{st.semester || "—"}</td>
              <td>
                <span className={`badge ${st.status === 'Active' ? 'active' : ''}`}>
                  {st.status || 'Active'}
                </span>
              </td>
              <td>
                <button 
                  onClick={() => {
                    // Save target student ID for enrollment override page
                    localStorage.setItem('selectedStudentForOverride', st.id);
                    setActivePage('OverrideEnrollmentC');
                  }}
                >
                  Manage Enrollment
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
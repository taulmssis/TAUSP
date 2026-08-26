import React, { useState } from 'react';

const INITIAL_STUDENTS = [
  { id: '20230101', name: 'Aytaj Mammadova', department: 'Computer Engineering', year: 'Year 2' },
  { id: '20230102', name: 'Hasanbey Aliyev', department: 'Computer Engineering', year: 'Year 2' },
  { id: '20220305', name: 'Elvin Ismayilov', department: 'Computer Engineering', year: 'Year 3' },
  { id: '20240012', name: 'Leyla Rahimli', department: 'Computer Engineering', year: 'Year 1' },
];

export default function StudentManagementA() {
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  // Form input states
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newYear, setNewYear] = useState('');

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newId.trim() || !newName.trim()) return;

    setStudents([
      ...students,
      {
        id: newId.trim(),
        name: newName.trim(),
        department: newDept.trim() || 'Computer Engineering',
        year: newYear.trim() || 'Year 1',
      },
    ]);

    // Reset inputs
    setNewId('');
    setNewName('');
    setNewDept('');
    setNewYear('');
    setShowAdd(false);
  };

  const handleDeleteStudent = (id) => {
    setStudents(students.filter((st) => st.id !== id));
  };

  const filteredStudents = students.filter(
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
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
      `}</style>

      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Student Management</h2>
        <button
          className="db-btn"
          style={{ background: '#645067', color: '#fff' }}
          onClick={() => setShowAdd(!showAdd)}
        >
          {showAdd ? 'Cancel' : '+ Add Student'}
        </button>
      </div>

      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        University-wide student roster and accounts.
      </p>

      {/* Inline Add Student Form */}
      {showAdd && (
        <form onSubmit={handleAddStudent} style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Student ID"
            value={newId}
            onChange={(e) => setNewId(e.target.value)}
            className="db-input"
            required
            style={{ width: '140px' }}
          />
          <input
            type="text"
            placeholder="Full Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="db-input"
            required
            style={{ width: '180px' }}
          />
          <input
            type="text"
            placeholder="Department"
            value={newDept}
            onChange={(e) => setNewDept(e.target.value)}
            className="db-input"
            style={{ width: '180px' }}
          />
          <input
            type="text"
            placeholder="Year (e.g. Year 1)"
            value={newYear}
            onChange={(e) => setNewYear(e.target.value)}
            className="db-input"
            style={{ width: '130px' }}
          />
          <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }}>
            Save
          </button>
        </form>
      )}

      {/* Roster Search Bar */}
      <input
        type="text"
        placeholder="Search by name or ID..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="db-input"
        style={{ width: '280px', marginBottom: '16px' }}
      />

      {/* Roster Table */}
      <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Year</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((st) => (
              <tr key={st.id}>
                <td>{st.id}</td>
                <td>{st.name}</td>
                <td>{st.department}</td>
                <td>{st.year}</td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    className="db-btn"
                    style={{ background: '#d9534f', color: '#fff' }}
                    onClick={() => handleDeleteStudent(st.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>
                  No students matched your query.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
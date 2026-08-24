import React, { useState, useEffect } from 'react';

export default function StudentsView({ sectionId, courseData, userRole = 'instructor' }) {
  const isCoordinator = userRole === 'coordinator';

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // If no sectionId is provided yet, fall back gracefully
    if (!sectionId) {
      setLoading(false);
      return;
    }

    const fetchStudents = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetching from your EnrollmentController endpoint
        const response = await fetch(`/api/enrollments/by-section/${sectionId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error(`Failed to load enrollments (${response.status})`);
        }

        const data = await response.json();
        setStudents(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [sectionId]);

  // Filter students based on search query
  const filteredStudents = students.filter((s) => {
    const fullName = `${s.studentFirstName} ${s.studentLastName}`.toLowerCase();
    const query = searchTerm.toLowerCase();
    return (
      fullName.includes(query) ||
      s.studentID.toString().includes(query) ||
      s.sectionCode?.toLowerCase().includes(query)
    );
  });

  return (
    <section>
      {/* Top Header & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: 0 }}>Enrolled Students</h3>
          <p style={{ marginTop: '4px', fontSize: '0.85rem', color: '#666' }}>
            Active student roster for {courseData?.code || 'this section'}.
          </p>
        </div>

        {/* Coordinator-only Action */}
        {isCoordinator && (
          <button
            className="btn-primary"
            style={{
              padding: '8px 14px',
              fontSize: '0.8rem',
              cursor: 'pointer',
              border: 'none',
              backgroundColor: '#645067',
              color: '#fff',
              borderRadius: '4px',
            }}
            onClick={() => alert('Open student registration/enrollment modal')}
          >
            + Register Student
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div style={{ marginBottom: '16px' }}>
        <input
          type="text"
          placeholder="Search by student name or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            padding: '8px 12px',
            width: '100%',
            maxWidth: '320px',
            fontSize: '0.85rem',
            borderRadius: '4px',
            border: '1px solid #ccc',
          }}
        />
      </div>

      {/* Loading & Error States */}
      {loading && <p style={{ color: '#666', fontSize: '0.9rem' }}>Loading roster from database...</p>}
      {error && <p style={{ color: '#dc3545', fontSize: '0.9rem' }}>Error: {error}</p>}

      {/* Roster Table */}
      {!loading && !error && (
        <table className="enroll-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
              <th style={{ padding: '10px' }}>Student ID</th>
              <th style={{ padding: '10px' }}>Full Name</th>
              <th style={{ padding: '10px' }}>Section</th>
              <th style={{ padding: '10px' }}>Enrolled Date</th>
              <th style={{ padding: '10px' }}>Status</th>
              {isCoordinator && <th style={{ padding: '10px', textAlign: 'right' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan={isCoordinator ? 6 : 5} style={{ padding: '16px', textAlign: 'center', color: '#888' }}>
                  No students found for this section.
                </td>
              </tr>
            ) : (
              filteredStudents.map((st) => (
                <tr key={st.enrollmentId} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px', fontWeight: '600' }}>{st.studentID}</td>
                  <td style={{ padding: '10px' }}>{st.studentFirstName} {st.studentLastName}</td>
                  <td style={{ padding: '10px' }}>
                    <span
                      style={{
                        background: '#eef2ff',
                        color: '#3730a3',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '0.78rem',
                        fontWeight: '500',
                      }}
                    >
                      {st.sectionCode || 'Sec 01'}
                    </span>
                  </td>
                  <td style={{ padding: '10px', color: '#555' }}>{st.enrollDate}</td>
                  <td style={{ padding: '10px' }}>
                    <span
                      style={{
                        color: st.status?.toLowerCase() === 'active' ? '#28a745' : '#dc3545',
                        fontWeight: '500',
                      }}
                    >
                      ● {st.status}
                    </span>
                  </td>
                  {isCoordinator && (
                    <td style={{ padding: '10px', textAlign: 'right' }}>
                      <button
                        onClick={() => alert(`Manage options for Enrollment #${st.enrollmentId}`)}
                        style={{
                          padding: '4px 8px',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          background: '#f0f0f0',
                          border: '1px solid #ccc',
                          borderRadius: '4px',
                        }}
                      >
                        Manage
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </section>
  );
}
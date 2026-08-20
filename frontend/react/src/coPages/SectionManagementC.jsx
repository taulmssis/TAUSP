import React, { useState, useEffect } from 'react';

export default function SectionManagementC({ selectedCourse, setActivePage }) {
  const [sections, setSections] = useState([]);
  const [newSectionNumber, setNewSectionNumber] = useState('');
  const [newCapacity, setNewCapacity] = useState('');
  const [assignedInstructor, setAssignedInstructor] = useState('');

  // Fetch sections for the specific course passed from MyCoursesC
  useEffect(() => {
    if (!selectedCourse) return;
    
    const token = localStorage.getItem('token');
    fetch(`/api/coordinator/courses/${selectedCourse.id}/sections`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => setSections(data))
      .catch((err) => console.error('Error fetching sections:', err));
  }, [selectedCourse]);

  const handleCreateSection = (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    fetch(`/api/coordinator/courses/${selectedCourse.id}/sections`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        sectionNumber: newSectionNumber,
        capacity: newCapacity,
        instructorId: assignedInstructor
      })
    })
      .then((res) => res.json())
      .then((created) => {
        setSections([...sections, created]);
        setNewSectionNumber('');
        setNewCapacity('');
      });
  };

  if (!selectedCourse) {
    return (
      <div className="page">
        <p>No course selected.</p>
        <button onClick={() => setActivePage('MyCoursesC')}>Back to Courses</button>
      </div>
    );
  }

  return (
    <div className="page section-management">
      <button onClick={() => setActivePage('MyCoursesC')} style={{ marginBottom: '15px' }}>
        &larr; Back to Department Courses
      </button>

      <h1>Section Management: {selectedCourse.code}</h1>
      <p>{selectedCourse.name}</p>

      {/* CREATE NEW SECTION FORM */}
      <div className="card" style={{ border: '1px solid #ddd', padding: '15px', marginBottom: '20px' }}>
        <h3>Add New Section</h3>
        <form onSubmit={handleCreateSection} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Section No (e.g. 01)"
            value={newSectionNumber}
            onChange={(e) => setNewSectionNumber(e.target.value)}
            required
          />
          <input
            type="number"
            placeholder="Capacity (e.g. 40)"
            value={newCapacity}
            onChange={(e) => setNewCapacity(e.target.value)}
            required
          />
          <button type="submit">Create Section</button>
        </form>
      </div>

      {/* EXISTING SECTIONS LIST */}
      <h3>Active Sections</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}>
            <th>Section</th>
            <th>Instructor</th>
            <th>Enrolled / Capacity</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sections.map((sec) => (
            <tr key={sec.id} style={{ borderBottom: '1px solid #eee' }}>
              <td>Section {sec.sectionNumber}</td>
              <td>{sec.instructorName || 'Unassigned'}</td>
              <td>{sec.enrolledCount || 0} / {sec.capacity}</td>
              <td>
                <button onClick={() => alert(`Editing section ${sec.sectionNumber}`)}>
                  Edit / Assign
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
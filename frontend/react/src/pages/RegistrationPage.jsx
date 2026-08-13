import React, { useState } from 'react';

export default function RegistrationPage() {
  // Student registration limit defaults
  const maxSemesterCredits = 20.0;

  // Student profile mock data (Prerequisite history)
  const studentCompletedCourses = ['MATH119', 'PHYS105', 'ENG101'];

  // Current enrolled courses state
  const [courses, setCourses] = useState([
    {
      id: '1',
      code: 'CENG230',
      name: 'Introduction to C Programming',
      credits: 3.0,
      section: '1',
      category: 'MUST',
      schedule: 'Mon 09:00 - 11:00',
      prereq: 'NONE'
    }
  ]);

  // Mock course database for checking prerequisites, capacity, schedule, etc.
  const courseDatabase = {
    'CENG213': {
      name: 'Data Structures',
      credits: 4.0,
      capacity: 30,
      enrolled: 15,
      prereq: 'CENG230',
      schedule: 'Wed 10:00 - 12:00'
    },
    'MATH120': {
      name: 'Calculus II',
      credits: 5.0,
      capacity: 50,
      enrolled: 50, // Full course example
      prereq: 'MATH119',
      schedule: 'Mon 09:00 - 11:00' // Schedule conflict with CENG230 example
    },
    'PHYS106': {
      name: 'General Physics II',
      credits: 4.0,
      capacity: 40,
      enrolled: 25,
      prereq: 'PHYS105',
      schedule: 'Thu 14:00 - 16:00'
    },
    'EE201': {
      name: 'Circuit Theory I',
      credits: 10.0,
      capacity: 35,
      enrolled: 10,
      prereq: 'NONE',
      schedule: 'Fri 09:00 - 12:00'
    }
  };

  // Form State
  const [courseCodeInput, setCourseCodeInput] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  
  // Feedback Messages
  const [errorMessage, setErrorMessage] = useState('');
  const [warningMessage, setWarningMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // CALCULATE CREDITS
  const usedCredits = courses.reduce((sum, c) => sum + Number(c.credits), 0);
  const remainingCredits = maxSemesterCredits - usedCredits;

  // ADD COURSE WITH CHECKS
  const handleAddCourse = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setWarningMessage('');
    setSuccessMessage('');

    const formattedCode = courseCodeInput.trim().toUpperCase();
    if (!formattedCode) return;

    // 1. Check if course exists in Database
    const dbCourse = courseDatabase[formattedCode];
    if (!dbCourse) {
      setErrorMessage(`Course "${formattedCode}" not found in catalog database.`);
      return;
    }

    // 2. Check if already added
    if (courses.some((c) => c.code === formattedCode)) {
      setErrorMessage(`You are already registered for ${formattedCode}.`);
      return;
    }

    // 3. HARD BLOCKER: Check Capacity
    if (dbCourse.enrolled >= dbCourse.capacity) {
      setErrorMessage(`Cannot add ${formattedCode}: Course section is full (Capacity: ${dbCourse.capacity}/${dbCourse.capacity}).`);
      return;
    }

    // 4. HARD BLOCKER: Check Prerequisites
    if (
      dbCourse.prereq !== 'NONE' &&
      !studentCompletedCourses.includes(dbCourse.prereq)
    ) {
      setErrorMessage(`Cannot add ${formattedCode}: Missing prerequisite course (${dbCourse.prereq}).`);
      return;
    }

    // 5. HARD BLOCKER: Check Remaining Credit Limit
    if (dbCourse.credits > remainingCredits) {
      setErrorMessage(
        `Cannot add ${formattedCode}: Exceeds available credit limit! Required: ${dbCourse.credits} cr, Remaining: ${remainingCredits} cr.`
      );
      return;
    }

    // 6. MINOR WARNING: Schedule Conflict Check
    const hasConflict = courses.some((c) => c.schedule === dbCourse.schedule);
    if (hasConflict) {
      setWarningMessage(
        `Warning: ${formattedCode} has a schedule overlap (${dbCourse.schedule}). Course was added with conflict.`
      );
    } else {
      setSuccessMessage(`Successfully registered for ${formattedCode}!`);
    }

    // Add Course to List
    const newCourse = {
      id: Date.now().toString(),
      code: formattedCode,
      name: dbCourse.name,
      credits: dbCourse.credits,
      section: '1',
      category: 'MUST',
      schedule: dbCourse.schedule,
      prereq: dbCourse.prereq
    };

    setCourses([...courses, newCourse]);
    setCourseCodeInput('');
  };

  // DROP COURSE
  const handleRemoveCourse = () => {
    if (!selectedCourseId) return;
    setCourses(courses.filter((course) => course.id !== selectedCourseId));
    setSelectedCourseId(null);
    setErrorMessage('');
    setWarningMessage('');
    setSuccessMessage('Course dropped successfully.');
  };

  return (
    <main className="content enrollment-content">
      {/* HEADER SECTION: Available Credits Bar */}
      <section className="widget-box" style={{ background: '#f6eff7', borderLeft: '4px solid #645067' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#333' }}>Course Registration</h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#666' }}>Add courses for the upcoming semester.</p>
          </div>
          
          {/* Credit Indicators */}
          <div style={{ display: 'flex', gap: '20px', background: '#fff', padding: '10px 16px', borderRadius: '6px', border: '1px solid #e0e0e0' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#666', display: 'block' }}>Max Limit</span>
              <strong style={{ fontSize: '1rem', color: '#333' }}>{maxSemesterCredits.toFixed(2)}</strong>
            </div>
            <div style={{ borderLeft: '1px solid #ddd', paddingLeft: '16px' }}>
              <span style={{ fontSize: '0.75rem', color: '#666', display: 'block' }}>Used Credits</span>
              <strong style={{ fontSize: '1rem', color: '#ba122b' }}>{usedCredits.toFixed(2)}</strong>
            </div>
            <div style={{ borderLeft: '1px solid #ddd', paddingLeft: '16px' }}>
              <span style={{ fontSize: '0.75rem', color: '#666', display: 'block' }}>Available Credits</span>
              <strong style={{ fontSize: '1rem', color: '#10b981' }}>{remainingCredits.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* FEEDBACK ALERTS */}
      {errorMessage && (
        <div style={{ padding: '12px 16px', background: '#fde8e8', color: '#ba122b', borderRadius: '6px', border: '1px solid #f8b4b4', fontSize: '0.88rem' }}>
          <i className="fa-solid fa-circle-xmark" style={{ marginRight: '8px' }}></i>
          {errorMessage}
        </div>
      )}

      {warningMessage && (
        <div style={{ padding: '12px 16px', background: '#fffbeb', color: '#b45309', borderRadius: '6px', border: '1px solid #fde68a', fontSize: '0.88rem' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i>
          {warningMessage}
        </div>
      )}

      {successMessage && (
        <div style={{ padding: '12px 16px', background: '#def7ec', color: '#03543f', borderRadius: '6px', border: '1px solid #84e1bc', fontSize: '0.88rem' }}>
          <i className="fa-solid fa-circle-check" style={{ marginRight: '8px' }}></i>
          {successMessage}
        </div>
      )}

      {/* ADD COURSE INPUT FORM */}
      <section className="widget-box">
        <h4 className="block-title">Add Course</h4>
        <form onSubmit={handleAddCourse} className="add-course-form">
          <div className="form-group">
            <label htmlFor="courseCode">Course Code:</label>
            <input
              id="courseCode"
              type="text"
              placeholder="e.g. CENG213, PHYS106"
              value={courseCodeInput}
              onChange={(e) => setCourseCodeInput(e.target.value)}
              className="enroll-input"
            />
          </div>
          <button type="submit" className="enroll-btn btn-primary">
            <i className="fa-solid fa-plus" style={{ marginRight: '6px' }}></i>
            Add Course
          </button>
        </form>
        <span style={{ fontSize: '0.75rem', color: '#888', marginTop: '8px', display: 'block' }}>
          Available test codes: <strong>CENG213</strong> (Valid), <strong>MATH120</strong> (Conflict & Full), <strong>PHYS106</strong> (Valid), <strong>EE201</strong> (Exceeds Credits)
        </span>
      </section>

      {/* ENROLLED COURSES TABLE */}
      <section className="widget-box">
        <h4 className="block-title">Selected Courses</h4>
        {courses.length === 0 ? (
          <p className="no-courses-msg">No courses selected yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="enroll-table">
              <thead>
                <tr>
                  <th>Select</th>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Credit</th>
                  <th>Schedule</th>
                  <th>Prerequisite</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => (
                  <tr key={course.id}>
                    <td>
                      <input
                        type="radio"
                        name="selectedCourse"
                        checked={selectedCourseId === course.id}
                        onChange={() => setSelectedCourseId(course.id)}
                      />
                    </td>
                    <td><strong>{course.code}</strong></td>
                    <td>{course.name}</td>
                    <td>{Number(course.credits).toFixed(2)}</td>
                    <td>{course.schedule}</td>
                    <td>{course.prereq}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="enroll-actions">
          <button 
            type="button" 
            className="enroll-btn btn-danger" 
            onClick={handleRemoveCourse}
            disabled={!selectedCourseId}
          >
            Drop Selected Course
          </button>
        </div>
      </section>
    </main>
  );
}
import React, { useState } from 'react';

export default function EnrollmentPage() {
  const [courseCodeInput, setCourseCodeInput] = useState('');
  const [courses, setCourses] = useState([
    { id: 'PERS0201', code: 'PERS0201', name: 'PERSIAN LANGUAGE I', credits: '4.00', section: '2', category: 'FREE ELECTIVE' }
  ]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [approvalRequested, setApprovalRequested] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // ADD COURSE: Adds course and resets approval status
  const handleAddCourse = (e) => {
    e.preventDefault();
    if (!courseCodeInput.trim()) return;

    const newCourse = {
      id: Date.now().toString(),
      code: courseCodeInput.toUpperCase(),
      name: `COURSE ${courseCodeInput.toUpperCase()}`,
      credits: '3.00',
      section: '1',
      category: 'MUST'
    };

    setCourses([...courses, newCourse]);
    setCourseCodeInput('');
    setApprovalRequested(false); // Reactivate approval button
  };

  // DROP COURSE: Removes course and resets approval status
  const handleRemoveCourse = () => {
    if (!selectedCourseId) return;
    setCourses(courses.filter((course) => course.id !== selectedCourseId));
    setSelectedCourseId(null);
    setApprovalRequested(false); // Reactivate approval button
  };

  // CONFIRM APPROVAL
  const handleConfirmApproval = () => {
    setApprovalRequested(true);
    setShowConfirmModal(false);
  };

  return (
    <main className="content enrollment-content">
      {/* SECTION 1: Student Information */}
      <section className="widget-box enroll-student-info">
        <dl className="profile-meta">
          <div><dt>Id Number:</dt><dd>2023000000</dd></div>
          <div><dt>Name:</dt><dd>WALTER WHITE</dd></div>
          <div><dt>Department:</dt><dd>PHYS</dd></div>
          <div><dt>Year:</dt><dd>4</dd></div>
          <div><dt>Sem no:</dt><dd>8</dd></div>
          <div><dt>Semester:</dt><dd>Spring 2026</dd></div>
          <div><dt>CumGpa:</dt><dd>3.50</dd></div>
          <div><dt>Standing:</dt><dd>UNSATISFACTORY</dd></div>
        </dl>
      </section>

      {/* SECTION 2 & 3: Selected Courses List & Remove Controls */}
      <section className="widget-box">
        <h4 className="block-title">Enrolled Courses</h4>
        {courses.length === 0 ? (
          <p className="no-courses-msg">No courses added yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="enroll-table">
              <thead>
                <tr>
                  <th>Select</th>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Credit</th>
                  <th>Section</th>
                  <th>Category</th>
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
                    <td>{course.code}</td>
                    <td>{course.name}</td>
                    <td>{course.credits}</td>
                    <td>{course.section}</td>
                    <td>{course.category}</td>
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
            Drop Course
          </button>
        </div>
      </section>

      {/* SECTION 6: Add Course Form */}
      <section className="widget-box">
        <h4 className="block-title">Add Course</h4>
        <form onSubmit={handleAddCourse} className="add-course-form">
          <div className="form-group">
            <label htmlFor="courseCode">Course Code:</label>
            <input
              id="courseCode"
              type="text"
              placeholder="e.g. CENG101"
              value={courseCodeInput}
              onChange={(e) => setCourseCodeInput(e.target.value)}
              className="enroll-input"
            />
          </div>
          <button type="submit" className="enroll-btn btn-primary">Add Course</button>
        </form>
      </section>

      {/* SECTION 7: Request Approval */}
      <section className="widget-box approval-box">
        <h4 className="block-title">Request Approval</h4>
        <p className="approval-text">
          Your advisor will be informed for your enrollment approval. Remember, your request cannot be revoked.
        </p>
        <button 
          type="button" 
          className={`enroll-btn ${approvalRequested ? 'btn-success' : 'btn-primary'}`}
          onClick={() => setShowConfirmModal(true)}
          disabled={approvalRequested}
        >
          {approvalRequested ? 'Approval Requested' : 'Request Enrollment Approval'}
        </button>
      </section>

      {/* CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h4 className="modal-title">Confirm Enrollment Request</h4>
            <p className="modal-body-text">
              Are you sure you want to submit your current course list for advisor approval?
            </p>
            <div className="modal-actions">
              <button 
                type="button" 
                className="enroll-btn btn-primary" 
                onClick={handleConfirmApproval}
              >
                Yes, Submit Request
              </button>
              <button 
                type="button" 
                className="enroll-btn btn-secondary" 
                onClick={() => setShowConfirmModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

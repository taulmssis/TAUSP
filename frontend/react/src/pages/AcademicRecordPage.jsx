import React from 'react';

export default function AcademicRecordPage() {
  const semesters = [
    {
      term: 'Fall 2024 - 2025',
      gpa: '3.60',
      cgpa: '3.45',
      courses: [
        { code: 'PHYS105', name: 'General Physics I', credit: '4.00', grade: 'AA' },
        { code: 'MATH119', name: 'Calculus I', credit: '5.00', grade: 'BA' },
        { code: 'ENG101', name: 'English for Academic Purposes', credit: '4.00', grade: 'AA' },
      ]
    },
    {
      term: 'Spring 2024 - 2025',
      gpa: '3.55',
      cgpa: '3.50',
      courses: [
        { code: 'PHYS106', name: 'General Physics II', credit: '4.00', grade: 'BA' },
        { code: 'MATH120', name: 'Calculus II', credit: '5.00', grade: 'AA' },
        { code: 'CENG230', name: 'Introduction to C Programming', credit: '3.00', grade: 'AA' },
      ]
    }
  ];

  return (
    <main className="content academic-record-content">
      {/* Overview & Summary Section */}
      <section className="widget-box">
        <div className="academic-record-header">
          <h3 className="enroll-title">Academic Record</h3>
          <a 
            href="https://catalog.metu.edu.tr/program.php?fac_prog=575" 
            target="_blank" 
            rel="noreferrer" 
            className="curriculum-link-btn"
          >
            <i className="fa-solid fa-arrow-up-right-from-square"></i> View Curriculum Catalog
          </a>
        </div>

        <dl className="profile-meta record-meta">
          <div><dt>Cumulative GPA:</dt><dd>3.50</dd></div>
          <div><dt>Academic Standing:</dt><dd>HONOR</dd></div>
          <div><dt>Graduation Status:</dt><dd>In Progress (102 / 135 Credits Completed)</dd></div>
          <div><dt>Completed Credits:</dt><dd>102.00</dd></div>
        </dl>
      </section>

      {/* Transcript / Semester History */}
      <section className="widget-box">
        <h4 className="block-title">Transcript History</h4>

        {semesters.map((sem, idx) => (
          <div key={idx} className="semester-block">
            <div className="semester-header">
              <h5>{sem.term}</h5>
              <div className="semester-stats">
                <span><strong>GPA:</strong> {sem.gpa}</span>
                <span><strong>CGPA:</strong> {sem.cgpa}</span>
              </div>
            </div>

            <div className="table-responsive">
              <table className="enroll-table">
                <thead>
                  <tr>
                    <th>Course Code</th>
                    <th>Course Name</th>
                    <th>Credit</th>
                    <th>Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {sem.courses.map((course, cIdx) => (
                    <tr key={cIdx}>
                      <td>{course.code}</td>
                      <td>{course.name}</td>
                      <td>{course.credit}</td>
                      <td><strong>{course.grade}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}

import React from 'react';

export default function AcademicRecordPage() {
  // Total Credit Targets
  const targetMetuCredits = 138.0;

  // Total Earned Credits
  const earnedMetuCredits = 102.0;
  const earnedEctsCredits = 180.0;

  // Single Overall Progress Percentage based on METU degree progress
  const progressPercent = Math.min(
    100,
    Math.round((earnedMetuCredits / targetMetuCredits) * 100)
  );

  const semesters = [
    {
      term: 'Fall 2024 - 2025',
      gpa: '3.60',
      cgpa: '3.45',
      courses: [
        { code: 'PHYS105', name: 'General Physics I', metuCredit: '4.00', ects: '6.00', grade: 'AA' },
        { code: 'MATH119', name: 'Calculus I', metuCredit: '5.00', ects: '7.00', grade: 'BA' },
        { code: 'ENG101', name: 'English for Academic Purposes', metuCredit: '4.00', ects: '6.00', grade: 'AA' },
      ]
    },
    {
      term: 'Spring 2024 - 2025',
      gpa: '3.55',
      cgpa: '3.50',
      courses: [
        { code: 'PHYS106', name: 'General Physics II', metuCredit: '4.00', ects: '6.00', grade: 'BA' },
        { code: 'MATH120', name: 'Calculus II', metuCredit: '5.00', ects: '7.00', grade: 'AA' },
        { code: 'CENG230', name: 'Introduction to C Programming', metuCredit: '3.00', ects: '5.00', grade: 'AA' },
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

        {/* SINGLE PROGRESS BAR */}
        <div style={{ marginTop: '12px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.88rem' }}>
            <span style={{ fontWeight: '600', color: '#555' }}>Degree Progress</span>
            <span style={{ fontWeight: '700', color: '#ba122b' }}>{progressPercent}%</span>
          </div>
          <div style={{ width: '100%', height: '10px', background: '#e0e0e0', borderRadius: '6px', overflow: 'hidden' }}>
            <div 
              style={{ 
                width: `${progressPercent}%`, 
                height: '100%', 
                background: '#ba122b', 
                borderRadius: '6px',
                transition: 'width 0.4s ease'
              }}
            ></div>
          </div>
        </div>

        {/* SUMMARY META METRICS */}
        <dl className="profile-meta record-meta">
          <div><dt>Cumulative GPA:</dt><dd>3.50</dd></div>
          <div><dt>Academic Standing:</dt><dd>HONOR</dd></div>
          <div><dt>Completed METU Credits:</dt><dd>{earnedMetuCredits.toFixed(2)} Cr</dd></div>
          <div><dt>Completed ECTS Credits:</dt><dd>{earnedEctsCredits.toFixed(2)} ECTS</dd></div>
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
                    <th>METU Credit</th>
                    <th>ECTS</th>
                    <th>Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {sem.courses.map((course, cIdx) => (
                    <tr key={cIdx}>
                      <td>{course.code}</td>
                      <td>{course.name}</td>
                      <td>{course.metuCredit}</td>
                      <td>{course.ects}</td>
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
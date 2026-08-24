import React from 'react';

export default function MyCoursesC({ setActivePage, setSelectedCourse }) {

  // Temporary mock data
  const myCourses = [
    {
      id: 1,
      code: "CNGB 111",
      name: "Introduction to Computer Engineering",
      department: "Computer Engineering",
      semester: "Fall 2026",
      studentsCount: 42,
      color: "purple"
    },
    {
      id: 2,
      code: "CNGB 213",
      name: "Advanced Computer Networks",
      department: "Computer Engineering",
      semester: "Fall 2026",
      studentsCount: 38,
      color: "teal"
    }
  ];

  const departmentCourses = [
    {
      id: 3,
      code: "CNGB 205",
      name: "Data Structures",
      department: "Computer Science",
      semester: "Fall 2026",
      studentsCount: 31,
      instructorName: "Dr. Sarah Johnson",
      sectionCount: 2,
      color: "blue"
    },
    {
      id: 4,
      code: "CNGB 301",
      name: "Database Systems",
      department: "Computer Science",
      semester: "Fall 2026",
      studentsCount: 41,
      instructorName: "Dr. Michael Brown",
      sectionCount: 2,
      color: "purple"
    },
    {
      id: 5,
      code: "CNGB 310",
      name: "Operating Systems",
      department: "Computer Science",
      semester: "Fall 2026",
      studentsCount: 36,
      instructorName: "Unassigned",
      sectionCount: 3,
      color: "teal"
    }
  ];

  return (
    <>
    <main className="main-content">
      <div className="greeting">
          <h2>Welcome back!</h2>
        </div>

      <section className="courses-container">

        {/* PAGE TITLE */}
        <div className="course-overview-header">
          <h3>Course Overview</h3>
        </div>


        {/* MY COURSES */}
        <div className="course-grid coordinator-course-grid">

          {myCourses.map((course) => (

            <div
              key={course.id}
              className="course-card"
              onClick={() => {
                setSelectedCourse(course);
                setActivePage('CourseDetailsC');
              }}
              style={{
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                height: '100%'
              }}
            >

              <div className={`card-banner banner-${course.color}`}></div>

              <div
                className="card-body"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1
                }}
              >

                <span
                  className="course-title"
                  style={{
                    fontWeight: '700',
                    fontSize: '0.9rem'
                  }}
                >
                  {course.code}: {course.name}
                </span>

                <span className="course-dept">
                  {course.department}
                </span>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: '12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    color: '#666'
                  }}
                >
                  <span>{course.semester}</span>

                  <span>
                    <strong>{course.studentsCount}</strong> Students
                  </span>
                </div>

              </div>

            </div>

          ))}

        </div>


        {/* SECTION DIVIDER */}
        <div className="course-divider">
          <span>My Courses</span>
        </div>


        {/* DEPARTMENT COURSES */}
        <div className="course-grid coordinator-course-grid">

          {departmentCourses.map((course) => (

            <div
              key={course.id}
              className="course-card"
              onClick={() => {
                setSelectedCourse(course);
                setActivePage('SectionManagementC');
              }}
              style={{
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                height: '100%'
              }}
            >

              <div className={`card-banner banner-${course.color}`}></div>

              <div
                className="card-body"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1
                }}
              >

                <span
                  className="course-title"
                  style={{
                    fontWeight: '700',
                    fontSize: '0.9rem'
                  }}
                >
                  {course.code}: {course.name}
                </span>

                <span className="course-dept">
                  {course.department}
                </span>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: '12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    color: '#666'
                  }}
                >
                  <span>{course.instructorName}</span>

                  <span>
                    <strong>{course.sectionCount}</strong> Sections
                  </span>
                </div>

              </div>

            </div>

          ))}

        </div>

      </section>

    </main>
    <aside className="right-sidebar">

        <div className="widget-box">
          <h4>Announcements</h4>

          <div className="widget-content">
            <p><strong>Faculty Notice:</strong></p>
            <p>Midterm grade entry closes on Nov 15th.</p>
            <p style={{ marginTop: '8px' }}>
              Best regards,<br />
              Frontend Team
            </p>
            <div>
            <button
              className="btn-primary"
              style={{
                padding: '8px',
                fontSize: '0.8rem',
                borderRadius: '4px',
                cursor: 'pointer',
                border: 'none'
              }}
              onClick={() => alert('Post Announcement Modal...')}
            >
              Post Announcement
            </button>
          </div>
          </div>
        </div>
      </aside>
    </>
  );
}

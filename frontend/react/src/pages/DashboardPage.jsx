import React, { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function CourseCard({ title, code, dept, color, onClick }) {
  return (
    <div 
      className="course-card"
      onClick={onClick}
      style={{ cursor: 'pointer', userSelect: 'none' }}
    >
      <div className={`card-banner banner-${color}`}></div>
      <div className="card-body">
        <span className="course-title">{code ? `${code}: ${title}` : title}</span>
        <span className="course-dept">{dept}</span>
      </div>
    </div>
  );
}

export default function DashboardPage({ setActivePage }) {
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/courses`);
        if (!response.ok) {
          throw new Error(`Status: ${response.status}`);
        }
        const data = await response.json();
        setCourses(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourses();
  }, []);

  return (
    <>
      <main className="main-content">
        <div className="greeting">
          <h2>Hi, NAME!</h2>
        </div>

        <section className="courses-container">
          <h3>Course overview</h3>

          {isLoading && <p>Loading courses...</p>}
          {error && <p style={{ color: 'red' }}>Error loading courses: {error}</p>}

          {!isLoading && !error && (
            <div className="course-grid">
              {courses.length === 0 ? (
                <p>No courses found.</p>
              ) : (
                courses.map((course, index) => (
                  <CourseCard 
                    key={course.id}
                    title={course.courseName}
                    code={course.courseCode}
                    dept={course.departmentName}
                    color={index % 2 === 0 ? 'gray' : 'purple'}
                    onClick={() => setActivePage && setActivePage('example1')}
                  />
                ))
              )}
            </div>
          )}
        </section>
      </main>

      <aside className="right-sidebar">
        <div className="widget-box">
          <h4>Announcements</h4>
          <div className="widget-content">
            <p><strong>Dear Users,</strong></p>
            <p>The website is under maintenance.</p>
            <p>Best regards,<br/>Frontend Team</p>
          </div>
        </div>

        <div className="widget-box">
          <h4>Upcoming events</h4>
          <div className="widget-content">
            <p className="muted-text">The awakening of the Backend</p>
            <a 
              href="#" 
              className="link-red" 
              onClick={(e) => {
                e.preventDefault();
                if (setActivePage) setActivePage('Calendar');
              }}
            >
              Go to calendar...
            </a>  
          </div>
        </div>
      </aside>
    </>
  );
}

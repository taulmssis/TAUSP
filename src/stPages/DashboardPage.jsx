import React from 'react';

function CourseCard({ title, dept, color, setActivePage }) {
  return (
    <div 
      className="course-card" 
      onClick={() => setActivePage && setActivePage('MyCourses')}
      style={{ cursor: 'pointer' }}
    >
      <div className={`card-banner banner-${color}`}></div>
      <div className="card-body">
        <span className="course-title">{title}</span>
        <span className="course-dept">{dept}</span>
      </div>
    </div>
  );
}

export default function DashboardPage({ setActivePage }) {
  return (
    <>
      <main className="main-content">
        <div className="greeting">
          <h2>Hi, NAME!</h2>
        </div>

        <section className="courses-container">
          <h3>Course overview</h3>
          <div className="course-grid">
            <CourseCard 
              title="Example 1" 
              dept="Department Name" 
              color="gray" 
              setActivePage={setActivePage}
            />
            <CourseCard 
              title="Example 2" 
              dept="Department Name" 
              color="purple" 
              setActivePage={setActivePage}
            />
          </div>
        </section>
      </main>

      <aside className="right-sidebar">
        <div className="widget-box">
          <h4>Announcements</h4>
          <div className="widget-content">
            <p><strong>Dear Users,</strong></p>
            <p>The website is in maintenance.</p>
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
                setActivePage('Calendar');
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
import React, { useState } from 'react';

export default function SupportPage() {
  const [formData, setFormData] = useState({
    subject: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Request submitted:', formData);
    setSubmitted(true);
    setFormData({ subject: '', message: '' });

    setTimeout(() => {
      setSubmitted(false);
    }, 4000);
  };

  return (
    <main className="content">
      <section className="support-container">
        <div className="support-header">
          <h1>Support Center</h1>
          <p>Have a question or running into an issue? We're here to help.</p>
        </div>

        {submitted && (
          <div className="alert-success">
            <i className="fa-solid fa-circle-check"></i>
            Your support request has been submitted successfully!
          </div>
        )}

        {/* REQUEST FORM */}
        <div className="support-card">
          <h3>Submit a Request</h3>
          <form onSubmit={handleSubmit} className="support-form">
            <div className="form-group">
              <label htmlFor="subject">Subject</label>
              <input
                type="text"
                id="subject"
                name="subject"
                placeholder="Brief description of the issue"
                value={formData.subject}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                name="message"
                rows="5"
                placeholder="Describe your issue in detail..."
                value={formData.message}
                onChange={handleChange}
                required
              ></textarea>
            </div>

            <button type="submit" className="submit-btn">
              Send Request
            </button>
          </form>
        </div>

        {/* FAQ SECTION */}
        <div className="support-card faq-section">
          <h3>Frequently Asked Questions</h3>
          
          <div className="faq-item">
            <p className="faq-question">
              <i className="fa-solid fa-circle-question"></i> How do I reset my account password?
            </p>
            <p className="faq-answer">
              You can request a password reset from the Login page by clicking on "Forgot password?".
            </p>
          </div>

          <div className="faq-item">
            <p className="faq-question">
              <i className="fa-solid fa-circle-question"></i> Who do I contact regarding enrollment issues?
            </p>
            <p className="faq-answer">
              Please submit your question using the form above with the subject "Enrollment Issue", and our team will assist you.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

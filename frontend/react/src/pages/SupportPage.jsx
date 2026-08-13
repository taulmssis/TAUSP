import React, { useState } from 'react';

export default function SupportPage() {
  const [openFaq, setOpenFaq] = useState(null);

  const faqs = [
    {
      id: 1,
      question: 'How do I reset my account password?',
      answer: 'You can request a password reset by sending an email to support@tau.edu.az with the subject "Password Reset". Please include your Student ID and full name in the email body.'
    },
    {
      id: 2,
      question: 'Who do I contact regarding enrollment issues?',
      answer: 'If you experience any course registration or enrollment issues, please email support@tau.edu.az with the subject "Enrollment Issue" and attach any relevant error screenshots.'
    },
    {
      id: 3,
      question: 'What are the IT Helpdesk working hours?',
      answer: 'Our support team is active Monday through Friday, from 09:00 to 17:00. Inquiries received over the weekend will be processed on the next business day.'
    }
  ];

  const toggleFaq = (id) => {
    setOpenFaq(openFaq === id ? null : id);
  };

  return (
    <main className="content" style={{ background: '#f8f9fa', minHeight: '100vh', padding: '40px 20px' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        
        {/* PAGE HEADER */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '700', color: '#333', marginBottom: '8px' }}>
            Help & Support Center
          </h2>
          <p style={{ color: '#666', fontSize: '0.95rem' }}>
            Find quick answers to common questions or reach out to our IT support team directly.
          </p>
        </div>

        {/* PRIMARY CONTACT CARD */}
        <section 
          style={{ 
            background: '#fff', 
            borderRadius: '10px', 
            padding: '28px 32px', 
            marginBottom: '32px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
            borderLeft: '5px solid #645067',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px'
          }}
        >
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: '700', letterSpacing: '0.5px', textTransform: 'uppercase', color: '#645067' }}>
              Direct Assistance
            </span>
            <h3 style={{ margin: '4px 0 6px 0', fontSize: '1.25rem', color: '#222' }}>
              Need help with your account or portal?
            </h3>
            <p style={{ margin: 0, color: '#666', fontSize: '0.88rem' }}>
              Send an email to our support team and we'll respond as soon as possible.
            </p>
          </div>

          <a 
            href="mailto:support@tau.edu.az" 
            style={{ 
              background: '#645067', 
              color: '#fff', 
              padding: '12px 20px', 
              borderRadius: '6px', 
              textDecoration: 'none', 
              fontWeight: '600', 
              fontSize: '0.9rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 6px rgba(100, 80, 103, 0.3)'
            }}
          >
            <i className="fa-solid fa-envelope"></i>
            Email support@tau.edu.az
          </a>
        </section>

        {/* FAQ ACCORDION SECTION */}
        <section 
          style={{ 
            background: '#fff', 
            borderRadius: '10px', 
            padding: '28px 32px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)'
          }}
        >
          <h3 style={{ fontSize: '1.15rem', color: '#333', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <i className="fa-solid fa-circle-question" style={{ color: '#645067' }}></i>
            Frequently Asked Questions
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {faqs.map((faq) => (
              <div 
                key={faq.id} 
                style={{ 
                  border: '1px solid #e2e8f0', 
                  borderRadius: '8px', 
                  overflow: 'hidden',
                  transition: 'border-color 0.2s'
                }}
              >
                <button 
                  type="button"
                  onClick={() => toggleFaq(faq.id)}
                  style={{ 
                    width: '100%', 
                    textAlign: 'left', 
                    padding: '14px 18px', 
                    background: openFaq === faq.id ? '#f6eff7' : '#fff', 
                    border: 'none', 
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '0.9rem',
                    color: openFaq === faq.id ? '#645067' : '#333',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span>{faq.question}</span>
                  <i 
                    className={`fa-solid ${openFaq === faq.id ? 'fa-chevron-up' : 'fa-chevron-down'}`} 
                    style={{ fontSize: '0.8rem', color: '#888' }}
                  ></i>
                </button>

                {openFaq === faq.id && (
                  <div 
                    style={{ 
                      padding: '14px 18px', 
                      background: '#fff', 
                      fontSize: '0.88rem', 
                      color: '#555', 
                      borderTop: '1px solid #eee', 
                      lineHeight: '1.6' 
                    }}
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}
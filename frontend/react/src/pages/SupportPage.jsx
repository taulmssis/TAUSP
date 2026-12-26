import React, { useState } from 'react';

export default function SupportPage() {
  const [openFaq, setOpenFaq] = useState(null);

  const faqs = [
    {
      id: 1,
      question: 'How do I reset my account password?',
      answer: 'This retired prototype has no live password recovery service. Ask the local demo administrator if you need a fictional demo account reset.'
    },
    {
      id: 2,
      question: 'Who do I contact regarding enrollment issues?',
      answer: 'Reproduce the issue using fictional local data only. This demonstration does not provide real university enrollment support.'
    },
    {
      id: 3,
      question: 'What are the IT Helpdesk working hours?',
      answer: 'There is no live IT helpdesk for this archived student project. Do not send real student IDs, passwords, or personal information.'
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
            Local demonstration guidance for this retired student project.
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
              This prototype is not connected to a live university helpdesk.
            </p>
          </div>

          <span style={{ color: "#645067", fontWeight: 600 }}>Demo only - no live support</span>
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
import { groups } from "./PlatformFAQ";

import { useState } from "react";
import styled from "styled-components";

export const FaQ = () => {
  const faqs = groups.map(([category, questions]) => ({
    category,
    questions: questions.map(([q, a]) => ({ q, a })),
  }));

  const [openIndex, setOpenIndex] = useState(null);

  const toggleQuestion = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  let counter = 0; // contador para índices únicos

  return (
    <FaQs>
      <div className="faq-container">
        <h2 className="faq-title">Preguntas Frecuentes</h2>
        {faqs.map((section, i) => (
          <div key={i} className="faq-section">
            <h3 className="faq-category">{section.category}</h3>
            {section.questions.map((item) => {
              const index = counter++;
              return (
                <div key={index} className="faq-item">
                  <button
                    className={`faq-question ${
                      openIndex === index ? "active" : ""
                    }`}
                    onClick={() => toggleQuestion(index)}>
                    {item.q}
                  </button>
                  <div
                    className={`faq-answer ${
                      openIndex === index ? "open" : ""
                    }`}>
                    <p>{item.a}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </FaQs>
  );
};

const FaQs = styled.div`
  .faq-container {
    max-width: 800px;
    margin: 50px auto;
    border-radius: 20px;
    padding: 40px;
  }

  .faq-title {
    text-align: center;
    font-size: 2.5rem;
    margin-bottom: 20px;
    letter-spacing: 1px;
    border-bottom: 2px solid var(--bg-secondary);
    padding-bottom: 10px;
  }

  .faq-category {
    font-size: 1.7rem;
    margin-top: 30px;
  }

  .faq-item {
    margin: 10px 0;
    border-bottom: 1px solid var(--bg-secondary);
  }

  .faq-question {
    background: none;
    border: none;
    color: var(--text-primary);
    font-size: 1.5rem;
    text-align: left;
    width: 100%;
    padding: 12px;
    cursor: pointer;
    transition: all 0.3s ease;
    font-weight: bold;
  }

  .faq-question:hover {
    color: var(--bg-secondary);
  }

  .faq-answer {
    max-height: 0;
    overflow: hidden;
    transition: all 0.4s ease;
    border-radius: 10px;
    margin: 5px 0;
  }

  .faq-answer.open {
    max-height: 200px;
    padding: 10px 15px;
  }

  .faq-answer p {
    margin: 0;
    line-height: 1.5;
  }

  .faq-question.active {
    color: var(--bg-secondary);
  }
`;

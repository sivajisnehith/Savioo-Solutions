import { Plus } from "lucide-react";

const questions = [
  {
    question: "Which languages does it speak?",
    answer:
      "Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and Indian English. Telugu mixed with everyday English is the one we have tested most.",
  },
  {
    question: "What if someone asks something it doesn’t know?",
    answer:
      "It doesn’t guess. It tells the customer your team will confirm, and your team follows up.",
  },
  {
    question: "Will people know they are talking to an AI?",
    answer:
      "The call should feel natural, but if someone asks, it says it is an automated assistant.",
  },
  {
    question: "Who does it call?",
    answer:
      "Only people who agreed to a call from your business. You confirm this before any call goes out.",
  },
  {
    question: "When does it call?",
    answer: "Between 9 am and 9 pm, India time. You can choose shorter hours.",
  },
  {
    question: "What do I see after a call?",
    answer:
      "The outcome, how long it lasted, a short summary and the written transcript.",
  },
  {
    question: "Where do the enquiries come from?",
    answer:
      "Today, you add a customer yourself or upload a contact list as a CSV file. Connections for website forms, Google Forms, and Facebook and Instagram lead ads are coming soon.",
  },
  {
    question: "How do we start?",
    answer:
      "Book a pilot. We begin with one type of enquiry and a few answers you approve, then set up the voice and language with you.",
  },
] as const;

/** Native disclosures, so every answer opens without the enhancement script. */
export function Faq() {
  return (
    <section
      className="section"
      id="faq"
      tabIndex={-1}
      aria-labelledby="faq-title"
    >
      <div className="wrap faq">
        <p className="eyebrow grad-s reveal">FAQ</p>
        <h2 className="h-split reveal" id="faq-title">
          Common questions. <span>Clear answers.</span>
        </h2>
        <div className="reveal">
          {questions.map(({ question, answer }, index) => (
            <details key={question} open={index === 0}>
              <summary>
                <h3>{question}</h3>
                <Plus aria-hidden="true" strokeWidth={1.75} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

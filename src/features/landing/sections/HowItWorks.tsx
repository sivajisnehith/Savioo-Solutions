import { DotIcon } from "../components/DotIcon.tsx";
import { Letters, sequence } from "../components/Letters.tsx";

const steps = [
  {
    icon: "list",
    title: "An Enquiry",
    items: [
      "Someone asks about your business and agrees to a call.",
      "It can come from your website form or a Google Form.",
      "It can also come from a Facebook or Instagram lead ad.",
    ],
  },
  {
    icon: "phone",
    title: "The Call",
    items: [
      "Savioo rings them and explains why it is calling.",
      "It asks if now is a good time to talk.",
      "It speaks everyday Telugu and keeps its turns short.",
    ],
  },
  {
    icon: "doc",
    title: "Your Answers",
    items: [
      "Your team writes and approves the information once.",
      { speaker: "Customer", quote: "డెలివరీతో పాటు ఫిట్టింగ్ కూడా చేస్తారా?" },
      {
        speaker: "Savioo",
        quote: "చేస్తామండి. మా టీమే వచ్చి టేబుల్ ఫిట్ చేస్తుంది. ఎక్స్‌ట్రా ఛార్జ్ ఏమీ లేదు.",
      },
      "A price you never gave is taken out before it can be spoken.",
    ],
  },
  {
    icon: "chat",
    title: "The Gaps",
    items: [
      "Some questions will not be in your information.",
      { speaker: "Customer", quote: "ఈఎంఐలో తీసుకోవచ్చా?" },
      {
        speaker: "Savioo",
        quote: "అది నాకు కచ్చితంగా తెలీదండి. మా టీమ్ మీకు కన్ఫర్మ్ చేస్తుంది.",
      },
      "Your team follows up, so the agent does not have to guess.",
    ],
  },
  {
    icon: "calendar",
    title: "Trying Again",
    items: [
      "If nobody picks up, it waits 30 minutes and tries again.",
      "It makes up to three calls in all.",
      "It calls only between 9 am and 9 pm.",
    ],
  },
  {
    icon: "check",
    title: "The Record",
    items: [
      "Every call lands in your history.",
      "You see the outcome and how long it lasted.",
      "You can read the written transcript.",
    ],
  },
] as const;
const languages = [
  "తెలుగు · Telugu",
  "हिन्दी · Hindi",
  "தமிழ் · Tamil",
  "ಕನ್ನಡ · Kannada",
  "മലയാളം · Malayalam",
  "English",
  "मराठी · Marathi",
  "বাংলা · Bengali",
  "ગુજરાતી · Gujarati",
  "ਪੰਜਾਬੀ · Punjabi",
  "ଓଡ଼ିଆ · Odia",
];

function LanguageStrip() {
  return (
    <div className="langs" aria-hidden="true">
      <ul>
        {Array.from({ length: 6 }, (_, repeat) =>
          languages.map((language) => (
            <li key={language + repeat}>{language}</li>
          )),
        )}
      </ul>
    </div>
  );
}

export function HowItWorks() {
  return (
    <>
      <section className="how-hero">
        <h1 className="display gsplit">
          <Letters text="How It Works" />
        </h1>
        <LanguageStrip />
      </section>
      <section className="growth">
        <h2 className="display grad reveal">
          You grow
          <br />
          the business.
        </h2>
      </section>
      <section className="stack wrap">
        {steps.map(({ icon, title, items }, index) => (
          <article style={sequence(index)} key={title}>
            <i className="dim" />
            <div>
              <DotIcon name={icon} />
              <h2>
                <i>0{index + 1}</i> {title}
              </h2>
            </div>
            <ol className="num" style={sequence(index + 1)}>
              {items.map((item) =>
                typeof item === "string" ? (
                  <li key={item}>{item}</li>
                ) : (
                  <li key={item.speaker}>
                    <b>{item.speaker}:</b> <span lang="te">“{item.quote}”</span>
                  </li>
                ),
              )}
            </ol>
          </article>
        ))}
      </section>
    </>
  );
}

import {
  BookOpenCheck,
  CalendarClock,
  ClipboardList,
  History,
  MessageCircleQuestionMark,
  PhoneCall,
} from "lucide-react";
import { assembly, instalments } from "../example.ts";
import { CardIcon } from "../components/CardIcon.tsx";
import { cardCount, Letters, sequence } from "../components/Letters.tsx";

const steps = [
  {
    icon: ClipboardList,
    title: "An Enquiry",
    items: [
      "Someone asks about your business and agrees to a call.",
      "You add them yourself or upload a contact list.",
      "Website forms and lead ads are coming soon.",
    ],
  },
  {
    icon: PhoneCall,
    title: "The Call",
    items: [
      "Savioo rings them and explains why it is calling.",
      "It asks if now is a good time to talk.",
      "It speaks everyday Telugu and keeps its turns short.",
    ],
  },
  {
    icon: BookOpenCheck,
    title: "Your Answers",
    items: [
      "Your team writes and approves the information once.",
      ...assembly,
      "A price you never gave is taken out before it can be spoken.",
    ],
  },
  {
    icon: MessageCircleQuestionMark,
    title: "The Gaps",
    items: [
      "Some questions will not be in your information.",
      ...instalments,
      "Your team follows up, so the agent does not have to guess.",
    ],
  },
  {
    icon: CalendarClock,
    title: "Trying Again",
    items: [
      "If nobody picks up, it waits 30 minutes and tries again.",
      "It makes up to three calls in all.",
      "It calls only between 9 am and 9 pm.",
    ],
  },
  {
    icon: History,
    title: "The Record",
    items: [
      "Every call lands in your history.",
      "You see the outcome and how long it lasted.",
      "You can read the written transcript.",
    ],
  },
] as const;
const languages = [
  [
    "తెలుగు · Telugu",
    "हिन्दी · Hindi",
    "தமிழ் · Tamil",
    "ಕನ್ನಡ · Kannada",
    "മലയാളം · Malayalam",
    "English",
  ],
  [
    "मराठी · Marathi",
    "বাংলা · Bengali",
    "ગુજરાતી · Gujarati",
    "ਪੰਜਾਬੀ · Punjabi",
    "ଓଡ଼ିଆ · Odia",
  ],
] as const;

/** Two rows gliding in opposite directions. The copies only fill the loop. */
function LanguageStrip() {
  return (
    <div className="langs">
      {languages.map((row) => (
        <div className="langs-row" key={row[0]}>
          {[0, 1, 2, 3].map((copy) => (
            <ul key={copy} aria-hidden={copy > 0 || undefined}>
              {row.map((language) => (
                <li key={language}>{language}</li>
              ))}
            </ul>
          ))}
        </div>
      ))}
    </div>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" tabIndex={-1} aria-labelledby="how-title">
      <div className="how-split">
        <header className="how-hero">
          <h2 className="display gsplit" id="how-title" data-replay="">
            <Letters text="How It Works" />
          </h2>
          <LanguageStrip />
        </header>
        <div className="stack" data-stack="" style={cardCount(steps.length)}>
          {steps.map(({ icon, title, items }, index) => (
            <article style={sequence(index)} key={title}>
              <i className="dim" />
              <div>
                <CardIcon icon={icon} />
                <h3>
                  <i>0{index + 1}</i> {title}
                </h3>
              </div>
              <ol className="num" style={sequence(index + 1)}>
                {items.map((item) =>
                  typeof item === "string" ? (
                    <li key={item}>{item}</li>
                  ) : (
                    <li key={item.speaker}>
                      <b>{item.speaker}:</b>{" "}
                      <span lang="te">“{item.quote}”</span>
                    </li>
                  ),
                )}
              </ol>
            </article>
          ))}
        </div>
      </div>
      <div className="growth">
        <p className="display grad reveal">
          You grow
          <br />
          the business.
        </p>
      </div>
    </section>
  );
}

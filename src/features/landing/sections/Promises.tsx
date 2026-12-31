import { Bot, Clock, PhoneOff, RotateCcw, UserCheck } from "lucide-react";
import { CardIcon } from "../components/CardIcon.tsx";

const promises = [
  {
    icon: UserCheck,
    title: "No cold calling.",
    text: "Savioo only rings people who already enquired with you and expect a follow-up call.",
  },
  {
    icon: Clock,
    title: "Polite hours, every day.",
    text: "Calls go out between 9 am and 9 pm. Anything that arrives later waits until morning.",
  },
  {
    icon: RotateCcw,
    title: "We try again, but not forever.",
    text: "If nobody picks up, it waits 30 minutes and tries again, up to three calls in all.",
  },
  {
    icon: PhoneOff,
    title: "We stop when asked.",
    text: "Someone who says “don’t call me” goes on a do-not-call list and is never rung again.",
  },
  {
    icon: Bot,
    title: "We don’t hide the AI.",
    text: "The call should feel natural, but if someone asks, it says it is an automated assistant.",
  },
] as const;

export function Promises() {
  return (
    <section
      className="section soft"
      id="promises"
      tabIndex={-1}
      aria-labelledby="promises-title"
    >
      <div className="wrap promises">
        <header>
          <p className="eyebrow grad-s reveal">How we call</p>
          <h2 className="h-split reveal" id="promises-title">
            Our Promises
          </h2>
          <p className="reveal">Rules every Savioo call follows.</p>
        </header>
        <ul>
          {promises.map(({ icon, title, text }) => (
            <li className="reveal" key={title}>
              <CardIcon icon={icon} />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

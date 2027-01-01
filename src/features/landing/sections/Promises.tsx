import { Bot, Clock, PhoneOff, RotateCcw, UserCheck } from "lucide-react";
import { cardCount, sequence } from "../components/Letters.tsx";
import { CardIcon } from "../components/CardIcon.tsx";
import {
  ConsentProof,
  DisclosureProof,
  HoursProof,
  RetryProof,
  StopProof,
} from "../components/PromiseProof.tsx";

const promises = [
  {
    icon: UserCheck,
    Proof: ConsentProof,
    title: "No cold calling.",
    text: "Savioo only rings people who agreed to a call from your business.",
  },
  {
    icon: Clock,
    Proof: HoursProof,
    title: "Polite hours, every day.",
    text: "Calls go out between 9 am and 9 pm. Anything that arrives later waits until morning.",
  },
  {
    icon: RotateCcw,
    Proof: RetryProof,
    title: "We try again, but not forever.",
    text: "If nobody picks up, it waits 30 minutes and tries again, up to three calls in all.",
  },
  {
    icon: PhoneOff,
    Proof: StopProof,
    title: "We stop when asked.",
    text: "Someone who says “don’t call me” goes on a do-not-call list and is never rung again.",
  },
  {
    icon: Bot,
    Proof: DisclosureProof,
    title: "We don’t hide the AI.",
    text: "The call should feel natural, but if someone asks, it says it is an automated assistant.",
  },
] as const;

export function Promises() {
  return (
    <section
      className="section soft promises-page"
      aria-labelledby="promises-title"
    >
      <div className="wrap promises">
        <header>
          <p className="eyebrow grad-s reveal">How we call</p>
          <h1 className="h-split reveal" id="promises-title">
            Our Promises
          </h1>
          <p className="reveal">
            Five rules for every Savioo call, and how each one is kept.
          </p>
        </header>
        <ul data-stack="" style={cardCount(promises.length)}>
          {promises.map(({ icon, title, text, Proof }, index) => (
            <li style={sequence(index)} key={title}>
              <div>
                <CardIcon icon={icon} />
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
              <Proof />
              <i className="dim" />
            </li>
          ))}
        </ul>
        <div className="promises-end reveal">
          <h2>See it with your own enquiries.</h2>
          <a href="#book-a-pilot" data-pilot="">
            Book a Pilot
          </a>
        </div>
      </div>
    </section>
  );
}

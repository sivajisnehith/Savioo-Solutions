import {
  CalendarCheck,
  PhoneForwarded,
  PhoneIncoming,
  Workflow,
} from "lucide-react";
import { CardIcon } from "../components/CardIcon.tsx";
import { Letters } from "../components/Letters.tsx";
import { Robot } from "../components/Robot.tsx";

const uses = [
  {
    icon: PhoneForwarded,
    title: "Enquiry Follow-Up",
    text: "Calls people who already asked about your business.",
    note: "Every pilot starts here",
  },
  {
    icon: PhoneIncoming,
    title: "Answering Your Number",
    text: "Picks up incoming calls, answers common questions and passes the caller to a person when needed.",
  },
  {
    icon: CalendarCheck,
    title: "Bookings and Reminders",
    text: "Books, moves and confirms appointments by phone.",
  },
  {
    icon: Workflow,
    title: "Custom Voice Agents",
    text: "A call flow built around how your business works and the tools you use.",
  },
] as const;

export function SetUp() {
  return (
    <section className="robot" aria-labelledby="goals">
      <Robot />
      <h2 className="gsplit" id="goals">
        <Letters text="What We Can Set Up" />
      </h2>
      <i className="spark"></i>
      <i className="spark"></i>
      <div className="wrap uses">
        {uses.map(({ icon, title, text, ...use }) => (
          <article className="card reveal" key={title}>
            <CardIcon icon={icon} />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
              {"note" in use && <p className="use-note">{use.note}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

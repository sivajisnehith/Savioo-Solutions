import {
  AudioLines,
  CalendarCheck,
  IndianRupee,
  ListChecks,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { site } from "../../../config/site.ts";
import { CardIcon } from "../components/CardIcon.tsx";
const links = [
  {
    icon: CalendarCheck,
    tag: "Start here",
    title: "Book a Pilot",
    text: "Begin with one type of enquiry and a few approved answers.",
    url: site.pilot,
    note: "Send an email",
  },
  {
    icon: IndianRupee,
    tag: "Pricing",
    title: "Ask for Your Rate",
    text: "Tell us how many enquiries you get, and we agree a rate with you.",
    url: site.pricing,
    note: "Send an email",
  },
  {
    icon: AudioLines,
    tag: "Listen",
    title: "Hear the Voices",
    text: "Play all six recordings and pick the one that sounds like your team.",
    url: "#recordings",
    note: "Voices",
  },
  {
    icon: ListChecks,
    tag: "Prepare",
    title: "What You Need",
    text: "One type of enquiry, a few questions with answers, and the topics that need a person.",
    url: "#how-it-works",
    note: "How It Works",
  },
  {
    icon: ShieldCheck,
    tag: "Trust",
    title: "Our Promises",
    text: "When we call, when we stop, and what we never do.",
    url: "#promises",
    note: "Promises",
  },
  {
    icon: LogIn,
    tag: "Customers",
    title: "Log In or Sign Up",
    text: "Already with us? See your calls, transcripts and usage.",
    url: site.appUrl,
    note: "voice.savioo.in",
  },
] as const;
export function GetStarted() {
  return (
    <>
      <section className="page-hero">
        <canvas id="network" aria-hidden="true"></canvas>
        <p className="eyebrow grad-s">Your turn</p>
        <h1>
          Get <span className="grad-s">Started</span>
        </h1>
        <p>Tell us what you sell and what people keep asking about it.</p>
      </section>
      <section className="refs wrap">
        {links.map(({ icon, tag, title, text, url, note }) => (
          <a href={url} key={title} className="ref reveal">
            <CardIcon icon={icon} />
            <div>
              <p className="eyebrow grad-s">{tag}</p>
              <h2>{title}</h2>
              <p>{text}</p>
              <small>
                {note} &nbsp;{url.startsWith("#") ? "→" : "↗"}
              </small>
            </div>
          </a>
        ))}
      </section>
    </>
  );
}

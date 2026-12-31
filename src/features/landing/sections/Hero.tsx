import {
  AudioLines,
  BadgeCheck,
  CalendarCheck,
  MessagesSquare,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";
import { HeroChat } from "../components/HeroChat.tsx";
import { CardIcon } from "../components/CardIcon.tsx";
import { clockText } from "../recordings.ts";
import { heroSample as sample } from "../wave.ts";
import { HearVoices } from "./HearVoices.tsx";
import { HowItWorks } from "./HowItWorks.tsx";
import { Pricing } from "./Pricing.tsx";
import { SetUp } from "./SetUp.tsx";

function SampleLabel() {
  return (
    <>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 4.6 Q5 1.8 7.6 3.2L21 10.8Q23 12 21 13.2L7.6 20.8Q5 22.2 5 19.4Z" />
        <path d="M5 3h5v18H5zM14 3h5v18h-5z" />
      </svg>
      <span>Hear a Telugu sample</span>
      <small aria-hidden="true">{clockText(sample.loud.length / 20)}</small>
    </>
  );
}

function Introduction() {
  return (
    <section className="hero">
      <div className="hero-inner">
        <div className="hero-copy">
          <h1>
            Follow up with leads <span>in everyday Telugu.</span>
          </h1>
          <p>
            Savioo’s AI calls people who opt in and answers their questions
            using only information you approve.
          </p>
          <div className="hero-actions">
            <button
              className="hero-sample"
              type="button"
              data-play={sample.file}
            >
              <SampleLabel />
            </button>
            <a className="hero-sample" href={`/savioo/voices/${sample.file}`}>
              <SampleLabel />
            </a>
            <a href="#how-it-works">
              How it works
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12h17M13 5l7 7-7 7" />
              </svg>
            </a>
          </div>
          <div role="status" className="audio-error" />
        </div>
        <HeroChat />
      </div>
    </section>
  );
}
export function Hero() {
  return (
    <>
      <Introduction />
      <Purpose />
      <HowItWorks />
      <SetUp />
      <HearVoices />
      <Pricing />
      <section className="section soft">
        <div className="wrap">
          <p className="eyebrow grad-s reveal">Take the tour</p>
          <h2 className="h-split reveal">
            See it, hear it. <span>From a filled form to a finished call.</span>
          </h2>
          <div className="cards">
            <a className="card reveal" href="#voices">
              <CardIcon icon={AudioLines} />
              <h3>Voices</h3>
              <p>Six recordings you can play right now.</p>
            </a>
            <a className="card reveal" href="#promises">
              <CardIcon icon={ShieldCheck} />
              <h3>Our Promises</h3>
              <p>When we call, when we stop, and what we never do.</p>
            </a>
            <a className="card reveal" href="#get-started">
              <CardIcon icon={CalendarCheck} />
              <h3>Get Started</h3>
              <p>Begin with one type of enquiry and a few approved answers.</p>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function Purpose() {
  return (
    <section className="section" id="purpose" tabIndex={-1}>
      <div className="wrap">
        <p className="eyebrow grad-s reveal">What it does</p>
        <h2 className="h-split reveal">
          Calls that sound human. <span>Made for Indian businesses.</span>
        </h2>
        <div className="cards">
          <article className="card reveal">
            <CardIcon icon={PhoneCall} />
            <h3>Calls Your Enquiries</h3>
            <p>
              Rings people who filled in your form or lead ad and agreed to a
              call.
            </p>
          </article>
          <article className="card reveal">
            <CardIcon icon={MessagesSquare} />
            <h3>Talks Like a Person</h3>
            <p>Everyday Telugu, with the English words everyone uses.</p>
          </article>
          <article className="card reveal">
            <CardIcon icon={BadgeCheck} />
            <h3>Answers What You Approve</h3>
            <p>Uses your own information, and leaves the rest to your team.</p>
          </article>
        </div>
      </div>
    </section>
  );
}

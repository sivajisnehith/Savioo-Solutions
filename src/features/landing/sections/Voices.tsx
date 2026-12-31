import { VoiceDemo } from "../components/VoiceDemo.tsx";
import { VoiceStory } from "../components/VoiceStory.tsx";
import { Letters } from "../components/Letters.tsx";
import { recordings } from "../recordings.ts";

/** Shown only when the enhancement script has not run. */
function PlainPlayers() {
  return (
    <ul className="wrap voice-files">
      {recordings.map(({ name, file }) => (
        <li key={file}>
          {name}
          <audio
            controls
            preload="none"
            aria-label={name}
            src={"/savioo/voices/" + file}
          />
        </li>
      ))}
    </ul>
  );
}

function FollowUp() {
  return (
    <>
      <Prompt />
      <section className="section">
        <div className="wrap cards">
          <article className="card anim-card reveal">
            <canvas data-toy="rocket" aria-hidden="true"></canvas>
            <h3>Follow Up</h3>
            <p>Each customer you add or upload gets a call.</p>
          </article>
          <article className="card anim-card reveal">
            <canvas data-toy="watch" aria-hidden="true"></canvas>
            <h3>At Polite Hours</h3>
            <p>
              Calls go out between 9 am and 9 pm. An enquiry at midnight waits
              until morning.
            </p>
          </article>
          <article className="card anim-card reveal">
            <canvas data-toy="flask" aria-hidden="true"></canvas>
            <h3>After a Real Test</h3>
            <p>
              We begin with one type of enquiry, then check the answers with you
              before going further.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}

export function Voices() {
  return (
    <>
      <section className="voices-hero">
        <canvas id="orbit" aria-hidden="true" />
        <h1 className="display gsplit">
          <Letters text="Voices" />
        </h1>
      </section>
      <div className="fall" aria-hidden="true" />
      <VoiceStory />
      <section className="section">
        <VoiceDemo
          phoneTitleId="voices-phone-title"
          note="Sample recordings, not customer calls."
        >
          <h2 className="h-split reveal" id="recordings" tabIndex={-1}>
            Hear the Voices
          </h2>
        </VoiceDemo>
        <PlainPlayers />
      </section>
      <FollowUp />
    </>
  );
}

function Prompt() {
  return (
    <section className="ask" aria-label="Tell it what to do">
      <div className="ask-box" aria-hidden="true">
        <span>
          <span className="q ph">What should your agent do?</span>
        </span>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        >
          <path d="M3 4l18 8-18 8 3-8-3-8ZM6 12h15" />
        </svg>
      </div>
    </section>
  );
}

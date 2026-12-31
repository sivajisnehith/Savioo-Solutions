import { VoiceStory } from "../components/VoiceStory.tsx";
import { Letters } from "../components/Letters.tsx";
import { clockText, recordings } from "../recordings.ts";

function VoiceCard({ name, file, loud }: (typeof recordings)[number]) {
  return (
    <article className="card voice reveal">
      <header>
        <button
          type="button"
          className="play"
          data-play={file}
          aria-label={"Play " + name}
        >
          <svg viewBox="0 0 14 14" aria-hidden="true">
            <path className="go" d="M3 0l11 7-11 7z" />
            <path className="stop" d="M1 0h4v14H1zM9 0h4v14H9z" />
          </svg>
        </button>
        <h3>{name}</h3>
        <small>{clockText(loud.length / 20)}</small>
      </header>
      <div className="scrub">
        <canvas aria-hidden="true" />
        <input
          type="range"
          min="0"
          max="100"
          step="0.5"
          defaultValue="0"
          aria-label={"Position in " + name + "’s recording"}
        />
      </div>
      <audio
        controls
        preload="none"
        aria-label={name}
        src={"/savioo/voices/" + file}
      />
    </article>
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
            <p>
              Each enquiry from your website form, Google Form, or Facebook and
              Instagram lead ads gets a call.
            </p>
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
      <section className="section plain">
        <div className="wrap">
          <h2 className="c reveal" id="recordings" tabIndex={-1}>
            Hear the Voices
          </h2>
          <div className="cards voices">
            {recordings.map((recording) => (
              <VoiceCard key={recording.file} {...recording} />
            ))}
          </div>
          <p className="more reveal" role="status" id="audio-note">
            Sample recordings, not customer calls.
          </p>
        </div>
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

import { site } from "../../../config/site.ts";
import { DotIcon } from "../components/DotIcon.tsx";

function Introduction() {
  return (
    <section className="hero">
      <h1>{site.name}</h1>
      <canvas id="fireworks" aria-hidden="true" />
      <div className="hero-copy">
        <h2>We handle the calls.</h2>
        <p>
          Savioo phones the people who <b>enquired with your business</b>, talks
          in <b>everyday Telugu</b> and answers from the{" "}
          <b>information you approve</b>.
        </p>
        <div>
          <a className="begin" href="#purpose">
            Begin &nbsp;↓
          </a>
          <button className="begin ghost" type="button" data-play="divya.mp3">
            Hear Divya
          </button>
          <a className="begin ghost" href="/savioo/voices/divya.mp3">
            Hear Divya
          </a>
        </div>
      </div>
      <p role="status" className="audio-error" />
    </section>
  );
}
export function Hero() {
  return (
    <>
      <Introduction />
      <Purpose />
      <section className="section soft">
        <div className="wrap">
          <p className="eyebrow grad-s reveal">Take the tour</p>
          <h2 className="h-split reveal">
            See it, hear it. <span>From a filled form to a finished call.</span>
          </h2>
          <div className="cards">
            <a className="card reveal" href="#how-it-works">
              <DotIcon name="bars" />
              <h3>How It Works</h3>
              <p>What happens before, during and after each call.</p>
            </a>
            <a className="card reveal" href="#voices">
              <DotIcon name="wave" />
              <h3>Voices</h3>
              <p>Six recordings you can play right now.</p>
            </a>
            <a className="card reveal" href="#pricing">
              <DotIcon name="target" />
              <h3>Pricing</h3>
              <p>Pay by the minute, and only when someone answers.</p>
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
            <DotIcon name="phone" />
            <h3>Calls Your Enquiries</h3>
            <p>
              Rings people who filled in your form or lead ad and agreed to a
              call.
            </p>
          </article>
          <article className="card reveal">
            <DotIcon name="chat" />
            <h3>Talks Like a Person</h3>
            <p>Everyday Telugu, with the English words everyone uses.</p>
          </article>
          <article className="card reveal">
            <DotIcon name="check" />
            <h3>Answers What You Approve</h3>
            <p>Uses your own information, and leaves the rest to your team.</p>
          </article>
        </div>
      </div>
    </section>
  );
}

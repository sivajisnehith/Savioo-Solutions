import { Ban, Mic } from "lucide-react";
import { sequence } from "./Letters.tsx";
import { CardIcon } from "./CardIcon.tsx";
function Comparison() {
  return (
    <section className="same">
      <div className="stage">
        <Flow />
        <div className="rule"></div>
        <h2>
          <span className="same-t" id="sameL">
            Sounds human,
          </span>{" "}
          <span className="same-t grad" id="sameR">
            stays honest.
          </span>
        </h2>
        <div className="duo">
          <article>
            <header>
              <CardIcon icon={Mic} />
              <h3>What It Does</h3>
            </header>
            <ol className="num" style={sequence(1)}>
              <li>
                Explains why it is calling, and asks if now is a good time.
              </li>
              <li>Finds each answer in the information you approved.</li>
              <li>Leaves anything it does not know to your team.</li>
            </ol>
          </article>
          <article>
            <header>
              <CardIcon icon={Ban} />
              <h3>What It Never Does</h3>
            </header>
            <ol className="num" style={sequence(2)}>
              <li>Cold calls people who never enquired.</li>
              <li>Quotes a price you did not give it.</li>
              <li>Rings before 9 am or after 9 pm.</li>
              <li>Calls again after someone says “don’t call me”.</li>
            </ol>
          </article>
        </div>
      </div>
    </section>
  );
}
function BeforeCall() {
  return (
    <div className="panel">
      <div className="wrap">
        <div>
          <p className="eyebrow grad-s">01 — Before the call</p>
          <h2>
            Made to
            <br />
            <span className="grad-s">sound real</span>.
          </h2>
        </div>
        <ol className="num" style={sequence(1)}>
          <li>
            It speaks the way your customers do on the phone:
            <ul>
              <li>
                ₹24,500 becomes{" "}
                <span lang="te">“ఇరవై నాలుగు వేల ఐదు వందల రూపాయలు”</span>.
              </li>
              <li>
                10:30 AM becomes <span lang="te">“ఉదయం పదిన్నర”</span>.
              </li>
              <li>
                15 January becomes <span lang="te">“జనవరి పదిహేను”</span>.
              </li>
            </ul>
          </li>
          <li>
            You choose the voice and the language during setup. Telugu mixed
            with everyday English is the one we have tested most.
          </li>
        </ol>
      </div>
    </div>
  );
}
function OnCall() {
  return (
    <div className="panel">
      <div className="wrap">
        <div>
          <p className="eyebrow grad-s">02 — On the call</p>
          <h2 className="lag">
            Made to
            <br />
            <span className="grad-s">listen</span>.
          </h2>
        </div>
        <ol className="num" style={sequence(2)}>
          <li>
            Cut in halfway through a sentence and it goes quiet, listens, and
            answers what you just asked.
          </li>
          <li>It answers first, then waits. There are no long speeches.</li>
          <li>It does not ask the same thing twice.</li>
          <li>
            If someone asks whether it is a real person, it says it is an
            automated assistant.
          </li>
        </ol>
      </div>
    </div>
  );
}
export function VoiceStory() {
  return (
    <>
      <section className="time">
        <div className="stage">
          <div className="track">
            <BeforeCall />
            <OnCall />
          </div>
          <canvas id="voice" aria-hidden="true"></canvas>
        </div>
      </section>
      <Comparison />
    </>
  );
}

function Flow() {
  return (
    <svg
      className="flow"
      viewBox="0 0 1000 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="flowg"
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2="1000"
        >
          <stop stopColor="#5a6fe0" />
          <stop offset=".5" stopColor="#6a4cc8" />
          <stop offset="1" stopColor="#c5447c" />
        </linearGradient>
      </defs>
      {[-60, 120, 270, 390, 610, 730, 880, 1060].map((x) => (
        <path
          key={x}
          pathLength="1"
          strokeDasharray="1"
          d={`M${x} 0C${x + (500 - x) * 0.12} 120 500 110 500 200`}
        />
      ))}
    </svg>
  );
}

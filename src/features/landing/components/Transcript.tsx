import { site } from "../../../config/site.ts";
import { BookOpen, UserRound } from "lucide-react";
const dialogue = [
  {
    id: "intro",
    role: "agent",
    lang: "en-IN",
    text: `Hi Asha, I’m ${site.name}, an AI assistant. You asked about our oak dining table. Is now a good time?`,
  },
  {
    id: "question",
    role: "customer",
    lang: "hi-Latn",
    text: "Haan, bas ek sawaal hai. Kya delivery ke saath assembly bhi included hai?",
  },
  {
    id: "answer",
    role: "agent",
    lang: "hi-Latn",
    text: "Ji haan. Delivery ke waqt hamari team table assemble kar degi. Koi extra charge nahi hai.",
  },
] as const;

function Turn({ role, lang, text }: (typeof dialogue)[number]) {
  const isAgent = role === "agent";
  return (
    <li>
      {isAgent ? (
        <img alt="" width="34" height="34" src="/mark.svg" />
      ) : (
        <span className="person">
          <UserRound size={19} />
        </span>
      )}
      <div>
        <strong className={isAgent ? undefined : "customer"}>
          {isAgent ? site.speaker : "Customer"}
        </strong>
        <p lang={lang}>{text}</p>
      </div>
    </li>
  );
}
function Waveform() {
  return (
    <svg width="94" height="36" viewBox="0 0 94 36" aria-hidden="true">
      {[
        4, 9, 5, 13, 23, 10, 28, 35, 21, 9, 16, 6, 4, 12, 23, 16, 28, 13, 7, 15,
        8, 4, 6,
      ].map((h, i) => (
        <path
          key={i}
          d={`M${i * 4 + 3} ${18 - h / 2}v${h}`}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
export function Transcript() {
  return (
    <article id="sample" tabIndex={-1} aria-labelledby="sample-title">
      <div className="paper">
        <div className="paperHead">
          <h2 id="sample-title">Sample transcript</h2>
          <Waveform />
        </div>
        <ol>
          {dialogue.map((turn) => (
            <Turn key={turn.id} {...turn} />
          ))}
        </ol>
        <aside>
          <BookOpen size={19} />
          <div>
            <strong>Sample FAQ</strong>
            <p>Delivery includes assembly at no extra charge.</p>
          </div>
        </aside>
      </div>
    </article>
  );
}

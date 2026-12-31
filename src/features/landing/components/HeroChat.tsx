import { assembly, instalments } from "../example.ts";
import { voiceScripts } from "../scripts.ts";
import { heroSample, restingWave, wavePath } from "../wave.ts";
import { CallHeader, CallKeys } from "./LiveCall.tsx";
import { PhoneFrame } from "./PhoneFrame.tsx";
import { VoiceThread } from "./VoiceThread.tsx";

function Wave() {
  return (
    <svg className="chat-wave" viewBox="0 0 640 240" aria-hidden="true">
      <path
        d={wavePath(restingWave)}
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeDasharray="0 9"
      />
    </svg>
  );
}

function Transcript() {
  return (
    <div
      className="call-captions"
      role="region"
      aria-labelledby="chat-title"
      tabIndex={0}
    >
      <ol className="chat-thread" data-inview="" aria-labelledby="chat-title">
        {[...assembly, ...instalments].map(
          ({ speaker, quote, translation }) => (
            <li
              key={quote}
              className={speaker === "Customer" ? "customer" : "agent"}
            >
              <div className="chat-bubble">
                <span className="sr">
                  {speaker === "Customer" ? speaker : "Savioo AI"}
                </span>
                <p lang="te">{quote}</p>
                <p>{translation}</p>
              </div>
            </li>
          ),
        )}
      </ol>
      <VoiceThread
        script={voiceScripts[heroSample.file].script}
        titleId="chat-title"
        hidden
      />
    </div>
  );
}

export function HeroChat() {
  return (
    <div className="hero-chat">
      <Wave />
      <PhoneFrame variant="chat-phone">
        <h2 id="chat-title" className="sr">
          Example conversation
        </h2>
        <CallHeader />
        <Transcript />
        <CallKeys />
      </PhoneFrame>
      <div className="chat-controls">
        <button type="button">
          <span>Show full chat</span>
          <span>
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 5v6h6M3 11a9 9 0 1 1 2 7" />
            </svg>
            Replay chat
          </span>
        </button>
      </div>
    </div>
  );
}

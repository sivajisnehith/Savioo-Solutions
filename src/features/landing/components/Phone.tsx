import { PhoneFrame } from "./PhoneFrame.tsx";
import { SaviooMark } from "./SaviooMark.tsx";

const chat = [
  [1, "నమస్కారం!"],
  [0, "ఫిట్టింగ్ కూడా చేస్తారా?"],
  [1, "చేస్తామండి."],
  [0, "ఆరుగురు కూర్చోవచ్చా?"],
  [1, "హాయిగా కూర్చోవచ్చండి."],
  [0, "ఈఎంఐలో తీసుకోవచ్చా?"],
  [1, "మా టీమ్ కన్ఫర్మ్ చేస్తుంది."],
] as const;
function Conversation() {
  return (
    <div className="words">
      <div id="feed">
        {[0, 1].map((repeat) =>
          chat.map(([agent, text]) => (
            <p key={repeat + text} className={agent ? "us" : ""}>
              <small>{agent ? "Savioo" : "Customer"}</small>
              <span lang="te">{text}</span>
            </p>
          )),
        )}
      </div>
    </div>
  );
}
function Keypad() {
  return (
    <div className="keys">
      <div>
        <svg viewBox="0 0 24 24">
          <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z" />
        </svg>
      </div>
      <div>
        <svg viewBox="0 0 24 24">
          <path d="M4 3h4v4H4zM10 3h4v4h-4zM16 3h4v4h-4zM4 9h4v4H4zM10 9h4v4h-4zM16 9h4v4h-4zM4 15h4v4H4zM10 15h4v4h-4zM16 15h4v4h-4z" />
        </svg>
      </div>
      <div>
        <svg viewBox="0 0 24 24">
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
        </svg>
      </div>
      <div className="end">
        <svg viewBox="0 0 24 24">
          <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.96.96 0 0 1 0-1.36C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.72c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85 1 1 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z" />
        </svg>
      </div>
    </div>
  );
}
export function Phone() {
  return (
    <PhoneFrame variant="phone">
      <div className="caller">
        <SaviooMark />
        <b>Savioo</b>
        <span id="timer">0:00</span>
      </div>
      <Conversation />
      <Keypad />
    </PhoneFrame>
  );
}

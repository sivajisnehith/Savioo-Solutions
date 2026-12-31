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
function Status() {
  return (
    <div className="status">
      <span>10:42</span>
      <svg viewBox="0 0 62 14">
        <rect x="0" y="9" width="3" height="5" rx="1" />
        <rect x="4.6" y="6.4" width="3" height="7.6" rx="1" />
        <rect x="9.2" y="3.4" width="3" height="10.6" rx="1" />
        <rect x="13.8" y="0" width="3" height="14" rx="1" />
        <path d="M28.5 2.2c2.9 0 5.5 1.1 7.4 3l1.3-1.4A12.4 12.4 0 0 0 28.5 .2c-3.4 0-6.5 1.4-8.7 3.6l1.3 1.4a10.5 10.5 0 0 1 7.4-3zm0 4.5c1.7 0 3.2.7 4.3 1.8l1.3-1.4a8 8 0 0 0-11.2 0l1.3 1.4a6 6 0 0 1 4.3-1.8zm0 4.4c-.9 0-1.6.3-2.2.9l2.2 2.2 2.2-2.2c-.6-.6-1.3-.9-2.2-.9z" />
        <rect
          x="40.6"
          y=".6"
          width="18"
          height="12.8"
          rx="3.6"
          fill="none"
          stroke="#fff"
          strokeOpacity=".45"
          strokeWidth="1.2"
        />
        <rect x="42.5" y="2.5" width="12" height="9" rx="2" />
        <path
          d="M60 4.7v4.6c1-.3 1.7-1.2 1.7-2.3S61 5 60 4.7z"
          fillOpacity=".5"
        />
      </svg>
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
    <div className="phone">
      <i></i>
      <i></i>
      <i></i>
      <i></i>
      <div className="glass">
        <div className="island"></div>
        <Status />
        <div className="caller">
          <svg viewBox="0 0 36 20">
            <g fill="none" stroke="#fff" strokeWidth="3">
              <circle cx="13" cy="10" r="7" />
              <circle cx="23" cy="10" r="7" />
            </g>
            <path
              d="M18 3.13a8.5 8.5 0 0 1 0 13.74 8.5 8.5 0 0 1 0-13.74z"
              fill="#ffb834"
            />
          </svg>
          <b>Savioo</b>
          <span id="timer">0:00</span>
        </div>
        <Conversation />
        <Keypad />
      </div>
    </div>
  );
}

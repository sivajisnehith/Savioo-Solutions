export function Robot() {
  return (
    <svg viewBox="0 0 280 200" aria-hidden="true">
      <RobotGradients />
      <path
        d="M52 120h70q18 6 18 40 0 24-10 24H50q-24 0-24-26 0-32 26-38z"
        fill="url(#rh)"
      />
      <path d="M62 118h64l-10 24q-34 14-54-8z" fill="url(#re)" />
      <path d="M46 184q-2-42 36-42 34 0 40 42z" fill="#efeafc" />
      <ellipse cx="184" cy="66" rx="13" ry="27" fill="url(#re)" />
      <rect x="30" y="4" width="150" height="116" rx="54" fill="url(#rh)" />
      <ellipse cx="26" cy="62" rx="19" ry="31" fill="url(#re)" />
      <path
        d="M24 40Q34-12 105-12T184 44"
        fill="none"
        stroke="url(#re)"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <rect x="58" y="38" width="108" height="62" rx="27" fill="url(#rs)" />
      <g fill="none" stroke="#fdebc9" strokeWidth="6.5" strokeLinecap="round">
        <path d="M83 74q12-17 24 0" />
        <path d="M128 74q12-17 24 0" />
      </g>
      <path
        d="M24 86q4 30 56 25"
        fill="none"
        stroke="#5a3bd0"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect x="76" y="103" width="24" height="14" rx="7" fill="#332474" />
      <path d="M72 171h52v14H70z" fill="#241760" />
      <path d="M150 106h102q9 0 6 9l-20 63q-2 7-10 7H122z" fill="url(#rl)" />
      <g id="stars" fill="#fdebc9">
        <path d="M212 124q3 14 16 17-13 3-16 17-3-14-15-17 12-3 15-17z" />
        <path d="M193 143q2 9 10 11-8 2-10 11-2-9-10-11 8-2 10-11z" />
      </g>
    </svg>
  );
}

function RobotGradients() {
  return (
    <defs>
      <linearGradient id="rh" x1="0" y1=".2" x2=".9" y2=".8">
        <stop stopColor="#b79cf2" />
        <stop offset=".35" stopColor="#e4dcf9" />
        <stop offset="1" stopColor="#f1edfb" />
      </linearGradient>
      <linearGradient id="re" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#7d5cec" />
        <stop offset="1" stopColor="#4b2cc0" />
      </linearGradient>
      <linearGradient id="rs" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#332474" />
        <stop offset="1" stopColor="#1e1450" />
      </linearGradient>
      <linearGradient id="rl" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#43329a" />
        <stop offset="1" stopColor="#291b68" />
      </linearGradient>
    </defs>
  );
}

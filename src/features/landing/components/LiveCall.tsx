import { Grid3x3, Mic, PhoneOff, Volume2 } from "lucide-react";
import { SaviooMark } from "./SaviooMark.tsx";

const levels = [
  5, 12, 6, 12, 7, 12, 7, 14, 8, 15, 9, 15, 9, 16, 10, 17, 11, 17,
] as const;

export function CallHeader({ name = "Savioo" }: { readonly name?: string }) {
  return (
    <div className="call-header">
      <div className="call-avatar">
        <SaviooMark />
      </div>
      <strong>{name}</strong>
      <p>
        <span className="call-timer" aria-hidden="true">
          0:00
        </span>
        <span aria-hidden="true">·</span>
        <span>Telugu</span>
      </p>
      <svg className="call-levels" viewBox="0 0 131 18" aria-hidden="true">
        {levels.map((height, index) => (
          <rect
            key={index}
            x={index * 7.4}
            y={18 - height}
            width="4"
            height={height}
            rx="2"
          />
        ))}
      </svg>
    </div>
  );
}

export function CallKeys() {
  return (
    <div className="call-keys" aria-hidden="true">
      {[Mic, Grid3x3, Volume2, PhoneOff].map((Icon, index) => (
        <span key={index}>
          <Icon strokeWidth={1.75} />
        </span>
      ))}
    </div>
  );
}

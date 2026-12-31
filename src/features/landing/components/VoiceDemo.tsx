import type { ReactNode } from "react";
import { clockText, recordings } from "../recordings.ts";
import { voiceScripts } from "../scripts.ts";
import { VoicePhone } from "./VoicePhone.tsx";

function VoicePick({ name, file, loud }: (typeof recordings)[number]) {
  const { script, about } = voiceScripts[file];
  return (
    <li>
      <button
        type="button"
        className="voice-pick"
        data-play={file}
        data-voice={name}
        data-script={script}
        aria-current={file === recordings[0].file}
      >
        <span className="voice-icon" aria-hidden="true">
          <svg viewBox="0 0 14 14">
            <path className="go" d="M3 0l11 7-11 7z" />
            <path className="stop" d="M1 0h4v14H1zM9 0h4v14H9z" />
          </svg>
        </span>
        <span>
          <b>
            <span className="sr">Play </span>
            {name}
          </b>
          <small>{about}</small>
        </span>
        <small>{clockText(loud.length / 20)}</small>
      </button>
    </li>
  );
}

interface VoiceDemoProps {
  readonly phoneTitleId: string;
  /** The heading above the voices. */
  readonly children: ReactNode;
  readonly note: ReactNode;
}

/** A phone beside the voices. Choosing a voice plays it and shows its words. */
export function VoiceDemo({ phoneTitleId, children, note }: VoiceDemoProps) {
  return (
    <div className="wrap voice-demo">
      <div>
        {children}
        <ul className="voice-picks">
          {recordings.map((recording) => (
            <VoicePick key={recording.file} {...recording} />
          ))}
        </ul>
        <div role="status" className="audio-error" />
      </div>
      <VoicePhone name={recordings[0].name} titleId={phoneTitleId} />
      <p className="voice-note">{note}</p>
    </div>
  );
}

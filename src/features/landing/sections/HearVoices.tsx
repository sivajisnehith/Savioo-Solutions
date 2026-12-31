import { VoicePhone } from "../components/VoicePhone.tsx";
import { clockText, recordings } from "../recordings.ts";
import { voiceScripts } from "../scripts.ts";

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

export function HearVoices() {
  return (
    <section className="section" id="hear" aria-labelledby="hear-title">
      <div className="wrap voice-demo">
        <div>
          <p className="eyebrow grad-s reveal">Hear it</p>
          <h2 className="h-split reveal" id="hear-title">
            Pick a voice. <span>Follow every word.</span>
          </h2>
          <ul className="voice-picks">
            {recordings.map((recording) => (
              <VoicePick key={recording.file} {...recording} />
            ))}
          </ul>
          <div role="status" className="audio-error" />
        </div>
        <VoicePhone name={recordings[0].name} />
        <p className="voice-note">
          Sample recordings, not customer calls.{" "}
          <a href="#voices">More about the voices</a>
        </p>
      </div>
    </section>
  );
}

import { find, item } from "../client/dom.ts";
import { restingWave, spectrumWave, wavePath } from "../wave.ts";
import { effect, reduced } from "./frames.ts";
import { spectrum } from "./spectrum.ts";

// Move the dots with the voice, then let them settle when it stops.
export function heroWave(audio: HTMLAudioElement) {
  const path = find(".chat-wave path");
  const voice = spectrum(audio);
  let wave = restingWave;
  let last = 0;
  const playing = () => !audio.paused && !reduced;
  const target = () => {
    const heard = playing() ? voice.read() : undefined;
    return heard ? spectrumWave(heard.bins, heard.width) : restingWave;
  };
  // Without Web Audio the recording still plays and the wave stays at rest.
  audio.addEventListener("play", () => {
    if (!reduced) voice.listen().catch(() => undefined);
  });
  effect(find(".hero-chat"), {
    animate: () => playing() || wave !== restingWave,
    frame(t) {
      const step = Math.min(0.05, Math.max(0, t - last));
      last = t;
      if (!playing() && wave === restingWave) return;
      const goal = target();
      const follow = reduced ? 1 : 1 - Math.exp(-step * 26);
      const next = wave.map(
        (level, index) => level + (item(goal, index) - level) * follow,
      );
      const settled =
        !playing() &&
        next.every(
          (level, index) => Math.abs(level - item(goal, index)) < 0.01,
        );
      wave = settled ? restingWave : next;
      path.setAttribute("d", wavePath(wave));
    },
  });
}

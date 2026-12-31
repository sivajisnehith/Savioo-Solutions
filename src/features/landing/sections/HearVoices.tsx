import { VoiceDemo } from "../components/VoiceDemo.tsx";

export function HearVoices() {
  return (
    <section className="section" id="hear" aria-labelledby="hear-title">
      <VoiceDemo
        phoneTitleId="home-phone-title"
        note={
          <>
            Sample recordings, not customer calls.{" "}
            <a href="#voices">More about the voices</a>
          </>
        }
      >
        <p className="eyebrow grad-s reveal">Hear it</p>
        <h2 className="h-split reveal" id="hear-title">
          Pick a voice. <span>Follow every word.</span>
        </h2>
      </VoiceDemo>
    </section>
  );
}

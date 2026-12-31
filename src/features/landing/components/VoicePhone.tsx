import { CallHeader, CallKeys } from "./LiveCall.tsx";
import { PhoneFrame } from "./PhoneFrame.tsx";
import { VoiceThread } from "./VoiceThread.tsx";

const titleId = "voice-phone-title";

export function VoicePhone({ name }: { readonly name: string }) {
  return (
    <PhoneFrame variant="chat-phone">
      <h3 id={titleId} className="sr">
        What the voice is saying
      </h3>
      <CallHeader name={name} />
      <div
        className="call-captions"
        role="region"
        aria-labelledby={titleId}
        tabIndex={0}
      >
        <VoiceThread script="classes" titleId={titleId} />
        <VoiceThread script="kavitha" titleId={titleId} hidden />
        <VoiceThread script="bhavani" titleId={titleId} hidden />
      </div>
      <CallKeys />
    </PhoneFrame>
  );
}

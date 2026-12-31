import { CallHeader, CallKeys } from "./LiveCall.tsx";
import { PhoneFrame } from "./PhoneFrame.tsx";
import { VoiceThread } from "./VoiceThread.tsx";

interface VoicePhoneProps {
  readonly name: string;
  readonly titleId: string;
}

export function VoicePhone({ name, titleId }: VoicePhoneProps) {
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

import { Check, PhoneMissed, PhoneOff } from "lucide-react";
import type { ReactNode } from "react";

// Each proof repeats what the app shows or a recording says. Update them together.
interface ProofProps {
  readonly caption: ReactNode;
  readonly children: ReactNode;
}

function Proof({ caption, children }: ProofProps) {
  return (
    <figure className="proof">
      {children}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export function ConsentProof() {
  return (
    <Proof caption="No tick, no call. You confirm this each time.">
      <p className="proof-row">
        <span className="proof-tick" aria-hidden="true">
          <Check />
        </span>
        The customer agreed to get a call from your business.
      </p>
    </Proof>
  );
}

export function HoursProof() {
  return (
    <Proof caption="The app does not accept calling hours outside these. You can choose shorter ones.">
      <div className="proof-hours reveal" aria-hidden="true">
        <i />
      </div>
      <p className="proof-times">
        <span>9 am</span> <span className="sr">to</span> <span>9 pm</span>
      </p>
    </Proof>
  );
}

export function RetryProof() {
  return (
    <Proof caption="You can see when the next try is due.">
      <p className="proof-row">
        <PhoneMissed aria-hidden="true" />
        <span>
          <b>Not answered</b>
          Again from 4:30 pm
        </span>
      </p>
    </Proof>
  );
}

export function StopProof() {
  return (
    <Proof caption="The number is also left out of any list you upload later.">
      <p className="proof-row proof-stop">
        <PhoneOff aria-hidden="true" />
        <span>
          <b>This customer does not want calls</b>
          They asked not to be called again, so Savioo will not call this
          number.
        </span>
      </p>
    </Proof>
  );
}

export function DisclosureProof() {
  return (
    <Proof
      caption={
        <>
          How Kavitha’s sample call begins.{" "}
          <a href="#recordings">Hear the voices</a>
        </>
      }
    >
      <blockquote className="proof-quote">
        <p lang="te">నమస్కారం, ప్రాంటో నుండి ఆటోమేటెడ్ కాల్.</p>
        <p>Hello, this is an automated call from Pronto.</p>
      </blockquote>
    </Proof>
  );
}

import { site } from "../../../config/site.ts";
import { Transcript } from "../components/Transcript.tsx";
import { CallToAction } from "../components/CallToAction.tsx";
export function Hero() {
  return (
    <div className="hero wrap">
      <div className="intro">
        <h1>
          Follow up by phone. <br />
          Answer questions <br />
          <em>on the spot.</em>
        </h1>
        <p>
          {site.name} is an AI voice agent for Indian businesses that calls
          people who’ve already enquired and answers their questions using your
          approved FAQs.
        </p>
        <CallToAction />
      </div>
      <Transcript />
    </div>
  );
}

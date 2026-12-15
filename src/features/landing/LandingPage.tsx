import { site } from "../../config/site.ts";
import { Hero } from "./sections/Hero.tsx";
import { HowItWorks } from "./sections/HowItWorks.tsx";
import { PilotFit } from "./sections/PilotFit.tsx";
import { Faq } from "./sections/Faq.tsx";
import { CallToAction } from "./components/CallToAction.tsx";
export function LandingPage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <PilotFit />
      <Faq />
      <section className="wrap closing">
        <h2>
          {site.pilotUrl
            ? "Ready to try a pilot?"
            : "See how an FAQ becomes a conversation."}
        </h2>
        <CallToAction position="closing" />
      </section>
    </>
  );
}

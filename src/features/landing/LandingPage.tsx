import { Hero } from "./sections/Hero.tsx";
import { Pricing } from "./sections/Pricing.tsx";
import { Promises } from "./sections/Promises.tsx";
import { Voices } from "./sections/Voices.tsx";

export function LandingPage() {
  return (
    <>
      <div className="view" id="home" tabIndex={-1}>
        <Hero />
      </div>
      <div className="view" id="voices" tabIndex={-1}>
        <Voices />
      </div>
      <div className="view" id="pricing" tabIndex={-1}>
        <Pricing />
      </div>
      <div className="view" id="promises" tabIndex={-1}>
        <Promises />
      </div>
    </>
  );
}

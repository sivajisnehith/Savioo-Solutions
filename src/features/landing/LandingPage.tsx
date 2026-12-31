import { Hero } from "./sections/Hero.tsx";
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
    </>
  );
}

import type { ReactNode } from "react";
import { site } from "../../config/site.ts";
import { pages } from "./pages.ts";
import { Hero } from "./sections/Hero.tsx";
import { HowItWorks } from "./sections/HowItWorks.tsx";
import { Voices } from "./sections/Voices.tsx";
import { Pricing } from "./sections/Pricing.tsx";
import { Promises } from "./sections/Promises.tsx";
import { GetStarted } from "./sections/GetStarted.tsx";

function UpNext({ id, label }: (typeof pages)[number]) {
  return (
    <section className="next wrap">
      <a className="next-link reveal" href={"#" + id}>
        <p className="eyebrow grad-s">Up Next</p>
        <div className="next-row">
          <h2>{label}</h2>
          <svg
            aria-hidden="true"
            viewBox="0 0 50 28"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M0 14h48M35 1l13 13-13 13" />
          </svg>
        </div>
        <canvas aria-hidden="true" />
      </a>
    </section>
  );
}
interface ViewProps {
  readonly page:
    (typeof pages)[number] | { readonly id: "home"; readonly label: "Home" };
  readonly next?: (typeof pages)[number];
  readonly children: ReactNode;
}
function View({ page, next, children }: ViewProps) {
  return (
    <div className="view" id={page.id} tabIndex={-1}>
      {children}
      {next && <UpNext {...next} />}
      <footer className="foot wrap">
        <span>{site.title}</span>
        <span>{page.label}</span>
      </footer>
    </div>
  );
}

export function LandingPage() {
  const [how, voices, pricing, promises, start] = pages;
  return (
    <>
      <View page={{ id: "home", label: "Home" }} next={how}>
        <Hero />
      </View>
      <View page={how} next={voices}>
        <HowItWorks />
      </View>
      <View page={voices} next={pricing}>
        <Voices />
      </View>
      <View page={pricing} next={promises}>
        <Pricing />
      </View>
      <View page={promises} next={start}>
        <Promises />
      </View>
      <View page={start}>
        <GetStarted />
      </View>
    </>
  );
}

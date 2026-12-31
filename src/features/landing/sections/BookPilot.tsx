import { ArrowRight, CalendarCheck } from "lucide-react";
import { site } from "../../../config/site.ts";

export function BookPilot() {
  return (
    <section
      className="section"
      id="book-a-pilot"
      aria-labelledby="pilot-title"
    >
      <div className="wrap">
        <div className="pilot reveal">
          <h2 className="h-split" id="pilot-title">
            Start with a pilot. <span>One type of enquiry is enough.</span>
          </h2>
          <p>Tell us what you sell and what people keep asking about it.</p>
          <div className="pilot-actions">
            <a href={site.pilot}>
              <CalendarCheck aria-hidden="true" />
              Book a Pilot
            </a>
            <a href="#get-started">
              What you need
              <ArrowRight aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

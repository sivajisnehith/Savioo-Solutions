import { CalendarCheck } from "lucide-react";
import { site } from "../../../config/site.ts";

export function BookPilot() {
  return (
    <section
      className="section"
      id="book-a-pilot"
      tabIndex={-1}
      aria-labelledby="pilot-title"
    >
      <div className="wrap">
        <div className="pilot reveal">
          <h2 className="h-split" id="pilot-title">
            Start with a pilot. <span>One type of enquiry is enough.</span>
          </h2>
          <p>Tell us what you sell and what people keep asking about it.</p>
          <a href={site.pilot} data-pilot="">
            <CalendarCheck aria-hidden="true" />
            Book a Pilot
          </a>
        </div>
      </div>
    </section>
  );
}

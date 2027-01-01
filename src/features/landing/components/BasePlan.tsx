/** The one published rate. */
export function BasePlan() {
  return (
    <section className="base-plan" aria-labelledby="base-plan-title">
      <div className="wrap">
        <div className="plan">
          <div>
            <h2 id="base-plan-title">Base plan</h2>
            <p>You pay for the time spent talking on calls.</p>
          </div>
          <p className="rate">
            <b className="grad">₹5</b>{" "}
            <span>
              <strong>+ GST</strong> per minute*
            </span>
          </p>
          <a href="#book-a-pilot" data-pilot="">
            Book a Pilot
          </a>
          <p className="plan-note">
            * Pricing is negotiable based on the number of calls.
          </p>
        </div>
      </div>
    </section>
  );
}

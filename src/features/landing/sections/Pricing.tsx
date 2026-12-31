import { Letters, sequence } from "../components/Letters.tsx";
import { CallDemo } from "../components/CallDemo.tsx";

function Benefits() {
  return (
    <section className="slow" data-inview="">
      <div className="speed" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <i
            key={i}
            style={{ ...sequence((i * 5) % 8), top: 42 + i * 3.1 + "%" }}
          />
        ))}
      </div>
      <p>What changes for your team?</p>
      <h2>
        <span className="l1">
          <Letters text="Dial less" />
        </span>
        <br />
        <span className="to">to </span>
        <span className="l2 gsplit">
          <Letters text="grow more." />
        </span>
      </h2>
    </section>
  );
}
export function Pricing() {
  return (
    <section id="pricing" tabIndex={-1} aria-labelledby="pricing-title">
      <div className="pricing-hero">
        <h2 className="display" id="pricing-title">
          <span className="w">Pay</span> <span className="w">only for</span>{" "}
          <span className="w grad">talk time.</span>
        </h2>
        <i className="ball" style={{ background: "#3d52d5" }}></i>
        <i className="ball" style={{ background: "#7a50c8" }}></i>
        <i className="ball" style={{ background: "#cb3d70" }}></i>
      </div>
      <CallDemo />
      <Benefits />
    </section>
  );
}

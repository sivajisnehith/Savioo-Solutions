import { Letters, sequence } from "../components/Letters.tsx";
import { Robot } from "../components/Robot.tsx";
import { CallDemo } from "../components/CallDemo.tsx";

function Rates() {
  return (
    <section className="section rates">
      <div className="wrap">
        <h2 className="grad reveal">₹5 to ₹10 a Minute</h2>
        <RateTable />
        <p className="more reveal">
          Your exact rate is agreed with you before you start.
        </p>
      </div>
    </section>
  );
}
function Benefits() {
  return (
    <>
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
      <ol className="prose">
        <li className="reveal">
          We agree your rate first, between ₹5 and ₹10 a minute.
        </li>
        <li className="reveal">
          You add credit, and calls draw it down as they happen.
        </li>
        <li className="reveal">
          You pay for time on the phone, rounded up to the next 10 seconds.
          Unanswered calls cost nothing.
        </li>
        <li className="reveal">
          As an example, 500 answered calls of 1 min 3 s are charged as 1 min 10
          s each, which comes to about ₹2,920 to ₹5,835.
        </li>
      </ol>
    </>
  );
}
function Setup() {
  return (
    <section className="robot">
      <Robot />
      <h2 className="gsplit" id="goals">
        <Letters text="What We Can Set Up" />
      </h2>
      <i className="spark"></i>
      <i className="spark"></i>
      <ol className="prose">
        <li className="reveal">
          <b>Enquiry follow-up.</b> Calls people who already asked about your
          business. Every pilot starts here.
        </li>
        <li className="reveal">
          <b>Answering your number.</b> Picks up incoming calls, answers common
          questions and passes the caller to a person when needed.
        </li>
        <li className="reveal">
          <b>Bookings and reminders.</b> Books, moves and confirms appointments
          by phone.
        </li>
        <li className="reveal">
          <b>Custom voice agents.</b> A call flow built around how your business
          works and the tools you use.
        </li>
      </ol>
    </section>
  );
}
export function Pricing() {
  return (
    <>
      <section className="pricing-hero">
        <h1 className="display">
          <span className="w">Pay</span> <span className="w">only for</span>{" "}
          <span className="w grad">talk time.</span>
        </h1>
        <i className="ball" style={{ background: "#3d52d5" }}></i>
        <i className="ball" style={{ background: "#7a50c8" }}></i>
        <i className="ball" style={{ background: "#cb3d70" }}></i>
      </section>
      <CallDemo />
      <Rates />
      <Benefits />
      <Setup />
    </>
  );
}

function RateTable() {
  return (
    <table className="reveal table">
      <thead>
        <tr>
          <th>Call</th>
          <th>Cost</th>
          <th>How it is counted</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">
            <small>01</small>Nobody Answers
          </th>
          <td>
            <b className="price">Free</b>
          </td>
          <td>You never pay for a call that is not picked up.</td>
        </tr>
        <tr>
          <th scope="row">
            <small>02</small>A Call of 50 Seconds
          </th>
          <td>
            <b className="price">₹4.17 to ₹8.34</b>
          </td>
          <td>Counted as 50 seconds, not a full minute.</td>
        </tr>
        <tr>
          <th scope="row">
            <small>03</small>A Call of 1 min 3 s
          </th>
          <td>
            <b className="price">₹5.84 to ₹11.67</b>
          </td>
          <td>
            Calls are rounded up to the next 10 seconds, so this is 1 min 10 s.
          </td>
        </tr>
      </tbody>
    </table>
  );
}

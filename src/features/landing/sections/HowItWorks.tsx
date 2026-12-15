import { steps } from "../landing.content.ts";
export function HowItWorks() {
  return (
    <section className="wrap section" id="how">
      <h2>How it works</h2>
      <ol className="steps">
        {steps.map(([Icon, title, body]) => (
          <li key={title}>
            <Icon size={30} strokeWidth={1.55} />
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

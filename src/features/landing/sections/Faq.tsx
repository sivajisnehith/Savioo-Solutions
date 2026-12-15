import { Plus } from "lucide-react";
import { questions } from "../landing.content.ts";
export function Faq() {
  return (
    <section className="wrap section split" id="faq">
      <h2>Common questions</h2>
      <div>
        {questions.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={20} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

import { Phone } from "./Phone.tsx";
function Answered() {
  return (
    <>
      <article className="sheet">
        <header>
          <h4>Asha</h4>
          <span>Example call record</span>
        </header>
        <dl>
          <div>
            <dt>Outcome</dt>
            <dd className="good">Answered</dd>
          </div>
          <div>
            <dt>Asked about</dt>
            <dd>Oak dining table</dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd>1 min 10 s</dd>
          </div>
          <div>
            <dt>Counted as</dt>
            <dd>2 minutes</dd>
          </div>
        </dl>
      </article>
      <article className="sheet">
        <header>
          <h4>Transcript</h4>
          <span>Asha, example</span>
        </header>
        <p>
          <small>Customer</small>
          <span lang="te">డెలివరీతో పాటు ఫిట్టింగ్ కూడా చేస్తారా?</span>
        </p>
        <p>
          <small>Savioo</small>
          <span lang="te">చేస్తామండి. మా టీమే వచ్చి టేబుల్ ఫిట్ చేస్తుంది.</span>
        </p>
      </article>
    </>
  );
}
function FollowUp() {
  return (
    <>
      <article className="sheet">
        <header>
          <h4>Ravi</h4>
          <span>Example call record</span>
        </header>
        <dl>
          <div>
            <dt>Outcome</dt>
            <dd>No answer</dd>
          </div>
          <div>
            <dt>Tries again</dt>
            <dd>In 30 minutes</dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd>0 min</dd>
          </div>
          <div>
            <dt>Cost</dt>
            <dd className="good">Free</dd>
          </div>
        </dl>
      </article>
      <article className="sheet">
        <header>
          <h4>For your team</h4>
          <span>Asha, example</span>
        </header>
        <p>
          <small>Customer asked</small>
          <span lang="te">ఈఎంఐలో తీసుకోవచ్చా?</span>
        </p>
        <p>
          <small>Why it is here</small>Instalments are not in your approved
          answers, so your team confirms.
        </p>
      </article>
    </>
  );
}
export function CallDemo() {
  return (
    <section className="call-demo">
      <div className="stage" aria-hidden="true">
        <Answered />
        <FollowUp />
        <Phone />
      </div>
    </section>
  );
}

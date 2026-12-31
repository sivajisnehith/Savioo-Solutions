import { Fragment } from "react";
import { scripts } from "../scripts.ts";

/** Each word is its own element, so it can light up as it is spoken. */
function Words({ text }: { readonly text: string }) {
  return text.split(" ").map((word, index) => (
    <Fragment key={index}>
      {index > 0 && " "}
      <span className="said">{word}</span>
    </Fragment>
  ));
}

interface VoiceThreadProps {
  readonly script: keyof typeof scripts;
  readonly titleId: string;
  readonly hidden?: boolean;
}

export function VoiceThread({ script, titleId, hidden }: VoiceThreadProps) {
  return (
    <ol
      className="voice-thread"
      data-script={script}
      hidden={hidden}
      aria-labelledby={titleId}
    >
      {scripts[script].map(({ speaker, text, translation }) => (
        <li
          key={text}
          className={speaker === "Customer" ? "customer" : "agent"}
        >
          <div className="chat-bubble">
            <span className="sr">{speaker}</span>
            <p lang="te">
              <Words text={text} />
            </p>
            <p>{translation}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

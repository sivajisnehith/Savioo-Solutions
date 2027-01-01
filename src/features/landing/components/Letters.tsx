import { Fragment, type CSSProperties } from "react";
export function sequence(index: number): CSSProperties & { "--i": number } {
  return { "--i": index };
}

/** How many cards a data-stack list holds. */
export function cardCount(
  count: number,
): CSSProperties & { "--cards": number } {
  return { "--cards": count };
}

export function Letters({ text }: { readonly text: string }) {
  const words = text.split(" ");
  return (
    <>
      <span className="sr">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => {
          const offset = words.slice(0, index).join("").length;
          return (
            <Fragment key={offset}>
              {index > 0 && " "}
              <span className="whitespace-nowrap">
                {Array.from(word, (letter, i) => (
                  <span
                    key={offset + i}
                    className="ch"
                    style={sequence(offset + i)}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </Fragment>
          );
        })}
      </span>
    </>
  );
}

import { Fragment } from "react";
import { CodePill } from "@/components/ui/CodePill";

export function RichText({ text }: { text: string }) {
  const parts = text.split("`");

  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <CodePill key={index} unspaced className="mx-0.5">
            {part}
          </CodePill>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

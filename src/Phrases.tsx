import { Fragment } from "react";

export default function Phrases({ children }: { children: string }) {
  const parts = children.replace(/([,.:;!?…]) /g, "$1\n").split("\n");
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="phrase">{part}</span>
    </Fragment>
  ));
}

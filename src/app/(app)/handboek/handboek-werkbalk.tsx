import type { ReactNode } from "react";
import { Werkbalk } from "../werkbalk";
import { ZijbalkKnop } from "./zijbalk-schil";

/** Werkbalk voor handboekschermen: zijbalk-knop + terug + titel links, acties rechts. */
export function HandboekWerkbalk(props: { terug?: string; titel?: string; acties?: ReactNode }) {
  return <Werkbalk links={<ZijbalkKnop />} {...props} />;
}

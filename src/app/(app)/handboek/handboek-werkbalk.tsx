import type { ComponentProps } from "react";
import { Werkbalk } from "../werkbalk";
import { ZijbalkKnop } from "../zijbalk-schil";

/** Bovenbalk van het leesscherm: met zijbalk-knop, en Beheer opent standaard Beheer → Handboek. */
export function HandboekWerkbalk({ beheer = "/beheer/handboek", ...props }: Omit<ComponentProps<typeof Werkbalk>, "links">) {
  return <Werkbalk links={<ZijbalkKnop />} beheer={beheer} {...props} />;
}

import { BarChart3, BookOpen, ClipboardList, ListChecks } from "lucide-react";
import type { Ordenbaar } from "@/kern/tegels";

const ICONEN = { handboek: BookOpen, taken: ListChecks, registraties: ClipboardList, financieel: BarChart3 } satisfies Record<Ordenbaar, unknown>;

/** Icoon van een tegel: hetzelfde op het startscherm en in Beheer. */
export function TegelIcoon({ sleutel }: { sleutel: Ordenbaar }) {
  const Icoon = ICONEN[sleutel];
  return <Icoon aria-hidden strokeWidth={1.75} />;
}

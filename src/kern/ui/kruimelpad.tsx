import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type Kruimel = { label: string; href?: string };

/** Kruimelpad: waar ben ik en hoe kom ik terug (SPEC §10.1). */
export function Kruimelpad({ stappen }: { stappen: Kruimel[] }) {
  return (
    <nav aria-label="Kruimelpad" className="-mx-1 overflow-x-auto">
      <ol className="flex items-center gap-1 text-sm text-muted-foreground">
        {stappen.map((s, i) => (
          <li key={`${s.label}-${i}`} className="flex shrink-0 items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden className="size-4" />}
            {s.href ? (
              <Link
                href={s.href}
                className="inline-flex min-h-10 items-center rounded-md px-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
              >
                {s.label}
              </Link>
            ) : (
              <span aria-current="page" className="px-1 text-foreground">
                {s.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { Button } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";

/**
 * Volgorde van een lijst wijzigen, overal hetzelfde: slepen aan de greep, of de pijltjes.
 *
 *   const { lijst, rij, ...s } = useSorteer(ids, bewaar); // uit elkaar halen, anders klaagt eslint over de ref
 *   <ul ref={lijst} className="flex flex-col">
 *     {ids.map((id) => <li key={id} {...rij(id)}>… <SorteerKnoppen s={s} id={id} naam="…" /></li>)}
 *
 * Tijdens het slepen verandert alleen de getoonde plek (CSS order); `bewaar` krijgt pas bij loslaten de nieuwe volgorde.
 */
export function useSorteer(ids: string[], bewaar: (ids: string[]) => void) {
  const lijst = useRef<HTMLUListElement>(null);
  const [sleep, setSleep] = useState<{ id: string; ids: string[] } | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const pak = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0) return;
    const andere = ids.filter((x) => x !== id);
    let nu = ids;
    const beweeg = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      const rijen = [...(lijst.current?.children ?? [])] as HTMLElement[];
      const midden = (x: string) => {
        const r = rijen.find((el) => el.dataset.sorteer === x)?.getBoundingClientRect();
        return r ? r.top + r.height / 2 : 0;
      };
      nu = andere.toSpliced(andere.filter((x) => midden(x) < m.clientY).length, 0, id);
      setSleep({ id, ids: nu });
      // Lange lijst: meeschuiven bij de rand van het scherm.
      if (m.clientY < 120) window.scrollBy(0, -12);
      else if (m.clientY > window.innerHeight - 80) window.scrollBy(0, 12);
    };
    const klaar = (doorgaan: boolean) => {
      stop.current?.();
      if (doorgaan && nu.some((x, i) => x !== ids[i])) bewaar(nu);
    };
    const los = (m: PointerEvent) => m.pointerId === e.pointerId && klaar(true);
    const af = (m: PointerEvent) => m.pointerId === e.pointerId && klaar(false);
    const toets = (k: KeyboardEvent) => k.key === "Escape" && klaar(false);
    stop.current = () => {
      window.removeEventListener("pointermove", beweeg);
      window.removeEventListener("pointerup", los);
      window.removeEventListener("pointercancel", af);
      window.removeEventListener("keydown", toets);
      stop.current = null;
      setSleep(null);
    };
    window.addEventListener("pointermove", beweeg);
    window.addEventListener("pointerup", los);
    window.addEventListener("pointercancel", af);
    window.addEventListener("keydown", toets);
  };

  const stap = (id: string, d: -1 | 1) => {
    const van = ids.indexOf(id);
    if (ids[van + d] !== undefined) bewaar(ids.filter((x) => x !== id).toSpliced(van + d, 0, id));
  };

  return {
    lijst,
    ids,
    pak,
    stap,
    /** Voor elke rij (direct kind van de lijst). */
    rij: (id: string) => ({
      "data-sorteer": id,
      "data-sleept": sleep?.id === id || undefined,
      style: sleep ? { order: sleep.ids.indexOf(id) } : undefined,
    }),
  };
}

/** Pijltjes en greep achter een rij. */
export function SorteerKnoppen({ s, id, naam, uit }: { s: Pick<ReturnType<typeof useSorteer>, "ids" | "pak" | "stap">; id: string; naam: string; uit?: boolean }) {
  const i = s.ids.indexOf(id);
  return (
    <span className="flex shrink-0 items-center">
      <Button type="button" variant="ghost" size="icon" aria-label={`${naam} omhoog`} disabled={uit || i === 0} onClick={() => s.stap(id, -1)}>
        <ArrowUp aria-hidden className="size-5" />
      </Button>
      <Button type="button" variant="ghost" size="icon" aria-label={`${naam} omlaag`} disabled={uit || i === s.ids.length - 1} onClick={() => s.stap(id, 1)}>
        <ArrowDown aria-hidden className="size-5" />
      </Button>
      {/* Alleen voor muis en vinger; met het toetsenbord zijn er de pijltjes. */}
      <span
        aria-hidden
        data-greep={id}
        title="Slepen"
        onPointerDown={(e) => !uit && s.pak(e, id)}
        className={cn("grid size-12 cursor-grab touch-none place-items-center text-muted-foreground select-none hover:text-foreground active:cursor-grabbing", uit && "opacity-50")}
      >
        <GripVertical className="size-6" />
      </span>
    </span>
  );
}

/** Zet op een rij die gesleept kan worden: gouden stippelrand op de plek waar hij komt. */
export const SLEEP_RIJ = "data-sleept:relative data-sleept:z-10 data-sleept:bg-messing/10 data-sleept:outline-2 data-sleept:outline-dashed data-sleept:-outline-offset-2 data-sleept:outline-messing";

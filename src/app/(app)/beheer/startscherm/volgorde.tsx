"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Clock, GripVertical } from "lucide-react";
import type { Ordenbaar } from "@/kern/tegels";
import { Button } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";
import { TegelIcoon } from "../../tegel-icoon";
import { zetVolgordeActie } from "./acties";

type Tegel = { sleutel: Ordenbaar; naam: string };
type Volgorde = { vestigingId: string | null; naam: string; tegels: Tegel[] };
type Sleep = { sleutel: Ordenbaar; x: number; y: number; dx: number; dy: number; breedte: number; hoogte: number };

/** Volgorde van de tegels per vestiging, op een klein startscherm: slepen en loslaten; geldt meteen. */
export function TegelVolgorde({ volgordes }: { volgordes: Volgorde[] }) {
  return (
    <section aria-labelledby="volgorde" className="flex flex-col gap-3">
      <h2 id="volgorde" className="text-xl font-semibold">
        Sleep de tegels naar hun plek
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {volgordes.map((v) => (
          <Startschermpje key={v.vestigingId ?? "beheerders"} v={v} />
        ))}
      </div>
    </section>
  );
}

function verzet(lijst: Tegel[], sleutel: Ordenbaar, naar: number) {
  const zonder = lijst.filter((t) => t.sleutel !== sleutel);
  return zonder.toSpliced(naar, 0, lijst.find((t) => t.sleutel === sleutel)!);
}

function Startschermpje({ v }: { v: Volgorde }) {
  const router = useRouter();
  const [tegels, setTegels] = useState(v.tegels);
  /** Volgorde tijdens het slepen; de andere tegels schuiven meteen opzij. */
  const [proef, setProef] = useState<Tegel[] | null>(null);
  const [sleep, setSleep] = useState<Sleep | null>(null);
  const [gekozen, setGekozen] = useState<Ordenbaar | null>(null);
  const [melding, setMelding] = useState("");
  const [fout, setFout] = useState("");
  const [bezig, start] = useTransition();
  const vak = useRef<HTMLUListElement>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const bewaar = (nieuw: Tegel[], t: Tegel) => {
    const oud = tegels;
    if (nieuw.every((x, i) => x.sleutel === oud[i]!.sleutel)) return;
    setTegels(nieuw);
    setFout("");
    start(async () => {
      const u = await zetVolgordeActie(v.vestigingId, nieuw.map((x) => x.sleutel));
      if (!u.ok) {
        setTegels(oud);
        return setFout(u.fout);
      }
      setMelding(`Bewaard: ${t.naam} staat nu op plek ${nieuw.indexOf(t) + 1}.`);
      router.refresh();
    });
  };

  /** Slepen begint pas na een paar pixels, zodat gewoon tikken de tegel kiest. */
  const pak = (e: React.PointerEvent<HTMLElement>, t: Tegel) => {
    if (bezig || e.button !== 0) return;
    const r = e.currentTarget.closest("li")!.getBoundingClientRect();
    const begin = { x: e.clientX, y: e.clientY };
    let volgorde = tegels;
    let sleept = false;
    const beweeg = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      if (!sleept && Math.hypot(m.clientX - begin.x, m.clientY - begin.y) < 6) return;
      sleept = true;
      setSleep({ sleutel: t.sleutel, x: m.clientX, y: m.clientY, dx: begin.x - r.left, dy: begin.y - r.top, breedte: r.width, hoogte: r.height });
      const onder = document.elementFromPoint(m.clientX, m.clientY)?.closest<HTMLElement>("[data-tegel]");
      if (onder && vak.current?.contains(onder)) {
        const naar = volgorde.findIndex((x) => x.sleutel === onder.dataset.tegel);
        if (volgorde[naar]!.sleutel !== t.sleutel) volgorde = verzet(volgorde, t.sleutel, naar);
      }
      setProef(volgorde);
    };
    const klaar = (doorgaan: boolean) => {
      stop.current?.();
      if (sleept && doorgaan) bewaar(volgorde, t);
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
      setProef(null);
    };
    window.addEventListener("pointermove", beweeg);
    window.addEventListener("pointerup", los);
    window.addEventListener("pointercancel", af);
    window.addEventListener("keydown", toets);
  };

  const nu = proef ?? tegels;
  const kies = tegels.find((t) => t.sleutel === gekozen);
  const plek = kies ? tegels.indexOf(kies) : -1;
  const stap = (n: -1 | 1) => kies && bewaar(verzet(tegels, kies.sleutel, plek + n), kies);

  return (
    <div role="group" aria-label={`Volgorde ${v.naam}`} className="flex flex-col gap-3 rounded-2xl bg-card p-4 sm:p-6">
      <h3 className="font-semibold">{v.naam}</h3>
      <p className="mx-auto flex items-center gap-2 rounded-lg border border-messing/40 px-3 py-1 text-sm text-messing/70" title="Inklokken staat altijd bovenaan">
        <Clock aria-hidden className="size-4" /> Inklokken
      </p>
      {/* Tijdens het slepen verandert alleen de getoonde plek (order); de elementen zelf blijven staan. */}
      <ul ref={vak} className="grid grid-cols-2 gap-2">
        {tegels.map((t) => {
          const i = nu.findIndex((x) => x.sleutel === t.sleutel);
          const gesleept = sleep?.sleutel === t.sleutel;
          return (
            <li key={t.sleutel} data-tegel={t.sleutel} style={{ order: i }} className={cn("min-w-0", nu.length % 2 === 1 && i === nu.length - 1 && "col-span-2")}>
              <button
                type="button"
                aria-pressed={gekozen === t.sleutel}
                onPointerDown={(e) => pak(e, t)}
                onClick={() => setGekozen((g) => (g === t.sleutel ? null : t.sleutel))}
                className={cn(
                  "relative h-24 w-full cursor-grab touch-pan-y rounded-xl bg-secondary outline-none select-none hover:bg-[#2e2e2e] focus-visible:ring-3 focus-visible:ring-ring/60",
                  gekozen === t.sleutel && "ring-2 ring-messing",
                  gesleept && "border-2 border-dashed border-messing bg-messing/10",
                )}
              >
                <span className={cn("contents", gesleept && "invisible")}>
                  <TegelInhoud t={t} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {kies && (
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" className="px-2" disabled={bezig || plek === 0} aria-label={`${kies.naam} naar voren`} onClick={() => stap(-1)}>
            <ChevronLeft aria-hidden className="size-5" /> Naar voren
          </Button>
          <Button type="button" variant="outline" className="px-2" disabled={bezig || plek === tegels.length - 1} aria-label={`${kies.naam} naar achteren`} onClick={() => stap(1)}>
            Naar achteren <ChevronRight aria-hidden className="size-5" />
          </Button>
        </div>
      )}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {melding}
      </p>
      {fout && (
        <p role="alert" className="text-sm text-destructive">
          {fout}
        </p>
      )}
      {sleep && (
        <div
          aria-hidden
          className="pointer-events-none fixed top-0 left-0 z-50 cursor-grabbing rounded-xl bg-[#363636] shadow-2xl shadow-black ring-2 ring-messing"
          style={{ width: sleep.breedte, height: sleep.hoogte, transform: `translate(${sleep.x - sleep.dx}px, ${sleep.y - sleep.dy}px) rotate(2deg)` }}
        >
          <TegelInhoud t={tegels.find((t) => t.sleutel === sleep.sleutel)!} />
        </div>
      )}
    </div>
  );
}

function TegelInhoud({ t }: { t: Tegel }) {
  return (
    <span className="flex h-full flex-col items-center justify-center gap-2 px-2 text-center text-sm font-semibold">
      {/* De greep reageert op een vinger in elke richting; op de rest van de tegel kun je verticaal scrollen. */}
      <GripVertical aria-hidden className="absolute top-0 right-0 size-9 touch-none p-2 text-muted-foreground" />
      <span className="text-messing [&_svg]:size-6">
        <TegelIcoon sleutel={t.sleutel} />
      </span>
      {t.naam}
    </span>
  );
}

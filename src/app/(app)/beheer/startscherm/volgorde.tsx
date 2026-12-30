"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Clock, GripVertical, RotateCcw } from "lucide-react";
import type { Ordenbaar } from "@/kern/tegels";
import { Button } from "@/kern/ui/button";
import { Melding } from "@/kern/ui/melding";
import { cn } from "@/kern/ui/utils";
import { useVerlaatWaarschuwing } from "@/kern/ui/verlaten";
import { TegelIcoon } from "../../tegel-icoon";
import { zetVolgordeActie } from "./acties";

type Tegel = { sleutel: Ordenbaar; naam: string };
type Volgorde = { vestigingId: string | null; naam: string; tegels: Tegel[] };
type Sleep = { sleutel: Ordenbaar; x: number; y: number; dx: number; dy: number; breedte: number; hoogte: number };

function verzet(lijst: Tegel[], sleutel: Ordenbaar, naar: number) {
  const zonder = lijst.filter((t) => t.sleutel !== sleutel);
  return zonder.toSpliced(naar, 0, lijst.find((t) => t.sleutel === sleutel)!);
}

const gelijk = (a: Tegel[], b: Tegel[]) => a.every((t, i) => t.sleutel === b[i]?.sleutel);

/** Volgorde van de tegels op een klein startscherm: slepen en loslaten, daarna Bewaren (of Herstel). */
export function TegelVolgorde({ v, children }: { v: Volgorde; children?: ReactNode }) {
  const router = useRouter();
  const [bewaard, setBewaard] = useState(v.tegels);
  const [tegels, setTegels] = useState(v.tegels);
  /** Volgorde tijdens het slepen; de andere tegels schuiven meteen opzij. */
  const [proef, setProef] = useState<Tegel[] | null>(null);
  const [sleep, setSleep] = useState<Sleep | null>(null);
  const [gekozen, setGekozen] = useState<Ordenbaar | null>(null);
  const [melding, setMelding] = useState("");
  const [fout, setFout] = useState("");
  const [bezig, start] = useTransition();
  const vak = useRef<HTMLUListElement>(null);
  /** Loslaten na slepen geeft ook een klik; die telt niet. */
  const netGesleept = useRef(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const gewijzigd = !gelijk(tegels, bewaard);
  useVerlaatWaarschuwing(gewijzigd);

  const zet = (nieuw: Tegel[]) => {
    setTegels(nieuw);
    setMelding("");
    setFout("");
  };
  const bewaar = () =>
    start(async () => {
      const u = await zetVolgordeActie(v.vestigingId, tegels.map((x) => x.sleutel));
      if (!u.ok) return setFout(u.fout);
      setBewaard(tegels);
      setMelding("Bewaard.");
      router.refresh();
    });

  /** Zonder slepen: tik op een tegel en dan op de plek waar hij moet komen. */
  const tik = (t: Tegel) => {
    if (netGesleept.current) return;
    if (kies && kies.sleutel !== t.sleutel) zet(verzet(tegels, kies.sleutel, tegels.indexOf(t)));
    setGekozen(kies ? null : t.sleutel);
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
      if (!sleept) setGekozen(null);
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
      netGesleept.current = sleept;
      setTimeout(() => (netGesleept.current = false));
      if (sleept && doorgaan) zet(volgorde);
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

  return (
    <section aria-labelledby="volgorde" className="flex flex-col gap-3">
      <h2 id="volgorde" className="text-xl font-semibold">
        Sleep de tegels naar hun plek
      </h2>
      {children}
      <div role="group" aria-label={`Volgorde ${v.naam}`} className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6">
      <p className="mx-auto flex items-center gap-2 rounded-lg border border-messing/40 px-3 py-1 text-sm text-messing/70" title="Inklokken staat altijd bovenaan">
        <Clock aria-hidden className="size-4" /> Inklokken
      </p>
      {/* Tijdens het slepen verandert alleen de getoonde plek (order); de elementen zelf blijven staan. */}
      <ul ref={vak} className="grid grid-cols-2 gap-4">
        {tegels.map((t) => {
          const i = nu.findIndex((x) => x.sleutel === t.sleutel);
          const gesleept = sleep?.sleutel === t.sleutel;
          return (
            <li key={t.sleutel} data-tegel={t.sleutel} style={{ order: i }} className={cn("min-w-0", nu.length % 2 === 1 && i === nu.length - 1 && "col-span-2")}>
              <button
                type="button"
                aria-pressed={gekozen === t.sleutel}
                onPointerDown={(e) => pak(e, t)}
                onClick={() => tik(t)}
                className={cn(
                  "relative h-24 w-full cursor-grab touch-pan-y rounded-xl bg-secondary outline-none select-none hover:bg-border focus-visible:ring-3 focus-visible:ring-ring/60",
                  gekozen === t.sleutel && "ring-2 ring-messing",
                  kies && gekozen !== t.sleutel && "outline-2 outline-messing/60 outline-dashed",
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
      <div className={cn("flex flex-wrap items-center gap-3", gewijzigd || kies || melding ? "min-h-12" : "-mt-4")}>
        {gewijzigd && (
          <>
            <Button type="button" bezig={bezig} onClick={bewaar}>
              Bewaren
            </Button>
            <Button type="button" variant="ghost" disabled={bezig} onClick={() => zet(bewaard)}>
              <RotateCcw aria-hidden /> Herstel
            </Button>
          </>
        )}
        <p role="status" className={cn("text-sm", kies ? "text-muted-foreground" : "text-succes")}>
          {kies ? `Tik op de plek waar ${kies.naam} moet komen.` : melding}
        </p>
      </div>
      {fout && <Melding soort="fout">{fout}</Melding>}
      {sleep && (
        <div
          aria-hidden
          className="pointer-events-none fixed top-0 left-0 z-50 cursor-grabbing rounded-xl bg-input shadow-2xl shadow-black ring-2 ring-messing"
          style={{ width: sleep.breedte, height: sleep.hoogte, transform: `translate(${sleep.x - sleep.dx}px, ${sleep.y - sleep.dy}px) rotate(2deg)` }}
        >
          <TegelInhoud t={tegels.find((t) => t.sleutel === sleep.sleutel)!} />
        </div>
      )}
      </div>
    </section>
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

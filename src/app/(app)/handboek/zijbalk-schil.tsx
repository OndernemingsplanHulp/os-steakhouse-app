"use client";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { PanelLeft } from "lucide-react";
import { buttonVariants } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";

/** Cookie met de voorkeur op brede schermen (alleen een weergavevoorkeur, geen gevoelige data). */
export const ZIJBALK_COOKIE = "handboek-zijbalk";
const BREED = "(min-width: 1024px)";
const ZIJBALK_ID = "handboek-zijbalk";

type Schil = { zichtbaar: boolean; wissel: () => void };
const SchilContext = createContext<Schil | null>(null);

function useBreed() {
  return useSyncExternalStore(
    (melding) => {
      const mq = window.matchMedia(BREED);
      mq.addEventListener("change", melding);
      return () => mq.removeEventListener("change", melding);
    },
    () => window.matchMedia(BREED).matches,
    () => true,
  );
}

/**
 * Schil van het handboek: zijbalk links, inhoud rechts (Apple HIG: sidebar + split view).
 * Breed scherm (≥ 1024 px, iPad liggend en pc): zijbalk naast de inhoud, standaard open, keuze
 * onthouden. Smaller (iPad staand): zijbalk schuift over de inhoud en sluit na het kiezen.
 * Op aanraakschermen opent vegen vanaf de linkerrand de zijbalk.
 */
export function ZijbalkSchil({
  startOpen,
  zijbalk,
  children,
}: {
  startOpen: boolean;
  zijbalk: ReactNode;
  children: ReactNode;
}) {
  const breed = useBreed();
  const pad = usePathname();
  const [vast, setVast] = useState(startOpen);
  const [over, setOver] = useState(false);
  const [vorigPad, setVorigPad] = useState(pad);
  if (pad !== vorigPad) {
    setVorigPad(pad);
    setOver(false);
  }

  const zichtbaar = breed ? vast : over;
  const wissel = useCallback(() => {
    if (window.matchMedia(BREED).matches) {
      setVast((v) => {
        document.cookie = `${ZIJBALK_COOKIE}=${v ? "dicht" : "open"}; path=/; max-age=31536000; samesite=lax`;
        return !v;
      });
    } else setOver((o) => !o);
  }, []);

  // Vegen vanaf de linkerrand opent; Escape sluit de zwevende zijbalk.
  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    const begin = (e: TouchEvent) => {
      const t = e.touches[0];
      start = t && t.clientX < 24 ? { x: t.clientX, y: t.clientY } : null;
    };
    const beweeg = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!start || !t) return;
      if (t.clientX - start.x > 60 && Math.abs(t.clientY - start.y) < 40) {
        start = null;
        if (window.matchMedia(BREED).matches) setVast(true);
        else setOver(true);
      }
    };
    const toets = (e: KeyboardEvent) => e.key === "Escape" && setOver(false);
    document.addEventListener("touchstart", begin, { passive: true });
    document.addEventListener("touchmove", beweeg, { passive: true });
    document.addEventListener("keydown", toets);
    return () => {
      document.removeEventListener("touchstart", begin);
      document.removeEventListener("touchmove", beweeg);
      document.removeEventListener("keydown", toets);
    };
  }, []);

  return (
    <SchilContext value={{ zichtbaar, wissel }}>
      <div className="flex min-h-dvh">
        <aside
          id={ZIJBALK_ID}
          aria-label="Handboek-navigatie"
          inert={!zichtbaar}
          className={cn(
            "z-40 shrink-0 overflow-hidden border-border bg-zijbalk transition-[width,transform] duration-250 ease-out",
            // smal: zwevend over de inhoud
            "fixed inset-y-0 left-0 w-75 border-r shadow-2xl shadow-black/60",
            over ? "translate-x-0" : "-translate-x-full",
            // breed: naast de inhoud, inklapbaar in breedte
            "lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 lg:shadow-none",
            vast ? "lg:w-75" : "lg:w-0 lg:border-r-0",
          )}
        >
          <div className="flex h-full w-75 flex-col">{zijbalk}</div>
        </aside>
        {over && !breed && (
          <div
            aria-hidden
            className="fixed inset-0 z-30 bg-black/50"
            onClick={() => setOver(false)}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </SchilContext>
  );
}

/** Zijbalk-knop linksboven in de werkbalk (zoals in Notities en Bestanden op de iPad). */
export function ZijbalkKnop() {
  const schil = useContext(SchilContext);
  if (!schil) return null;
  const label = schil.zichtbaar ? "Zijbalk verbergen" : "Zijbalk tonen";
  return (
    <button
      type="button"
      onClick={schil.wissel}
      aria-label={label}
      title={label}
      aria-expanded={schil.zichtbaar}
      aria-controls={ZIJBALK_ID}
      className={buttonVariants({ variant: "werkbalk", size: "icon" })}
    >
      <PanelLeft aria-hidden className="size-6" strokeWidth={1.75} />
    </button>
  );
}

"use client";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { PanelLeft } from "lucide-react";
import { buttonVariants } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";
import { geldigeBreedte, ZIJBALK_BREEDTE, ZIJBALK_BREEDTE_COOKIE } from "./zijbalk-breedte";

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
  startBreedte = ZIJBALK_BREEDTE.standaard,
  zijbalk,
  children,
}: {
  startOpen: boolean;
  startBreedte?: number;
  zijbalk: ReactNode;
  children: ReactNode;
}) {
  const breed = useBreed();
  const pad = usePathname();
  const [vast, setVast] = useState(startOpen);
  const [over, setOver] = useState(false);
  const [vorigPad, setVorigPad] = useState(pad);
  const [breedte, setBreedte] = useState(startBreedte);
  const [slepen, setSlepen] = useState(false);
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

  const zetBreedte = useCallback((px: number) => {
    const b = geldigeBreedte(String(px));
    setBreedte(b);
    document.cookie = `${ZIJBALK_BREEDTE_COOKIE}=${b}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  return (
    <SchilContext value={{ zichtbaar, wissel }}>
      <div
        className="flex min-h-dvh"
        style={{ "--zijbalk-breedte": `${breedte}px` } as CSSProperties}
      >
        <aside
          id={ZIJBALK_ID}
          aria-label="Handboek-navigatie"
          inert={!zichtbaar}
          className={cn(
            "z-40 shrink-0 overflow-hidden border-border bg-zijbalk",
            !slepen && "transition-[width,transform] duration-250 ease-out",
            // smal: zwevend over de inhoud
            "fixed inset-y-0 left-0 w-75 border-r shadow-2xl shadow-black/60",
            over ? "translate-x-0" : "-translate-x-full",
            // breed: naast de inhoud, inklapbaar in breedte
            "lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 lg:shadow-none",
            vast ? "lg:w-(--zijbalk-breedte)" : "lg:w-0 lg:border-r-0",
          )}
        >
          <div className="flex h-full w-75 flex-col lg:w-(--zijbalk-breedte)">{zijbalk}</div>
        </aside>
        {breed && vast && (
          <Sleepgreep
            breedte={breedte}
            onSlepen={setSlepen}
            onBreedte={setBreedte}
            onKlaar={zetBreedte}
          />
        )}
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

/**
 * Greep op de rand van de zijbalk om hem breder of smaller te maken (zoals in Finder en Mail).
 * Slepen met muis, vinger of pen; met het toetsenbord de pijltjestoetsen (Home = standaard).
 * Dubbelklikken zet de standaardbreedte terug.
 */
function Sleepgreep({
  breedte,
  onSlepen,
  onBreedte,
  onKlaar,
}: {
  breedte: number;
  onSlepen: (s: boolean) => void;
  onBreedte: (px: number) => void;
  onKlaar: (px: number) => void;
}) {
  const stap = 16;
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Breedte van de zijbalk"
      aria-controls={ZIJBALK_ID}
      aria-valuenow={breedte}
      aria-valuemin={ZIJBALK_BREEDTE.min}
      aria-valuemax={ZIJBALK_BREEDTE.max}
      tabIndex={0}
      title="Sleep om de zijbalk breder of smaller te maken"
      className="group sticky top-0 z-40 -ml-3 hidden h-dvh w-6 shrink-0 cursor-col-resize touch-none outline-none lg:block"
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        onSlepen(true);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        onBreedte(geldigeBreedte(String(e.clientX)));
      }}
      onPointerUp={(e) => {
        e.currentTarget.releasePointerCapture(e.pointerId);
        onSlepen(false);
        onKlaar(e.clientX);
      }}
      onDoubleClick={() => onKlaar(ZIJBALK_BREEDTE.standaard)}
      onKeyDown={(e) => {
        const nieuw =
          e.key === "ArrowRight"
            ? breedte + stap
            : e.key === "ArrowLeft"
              ? breedte - stap
              : e.key === "Home"
                ? ZIJBALK_BREEDTE.standaard
                : null;
        if (nieuw === null) return;
        e.preventDefault();
        onKlaar(nieuw);
      }}
    >
      <div className="mx-auto h-full w-0.5 bg-transparent transition-colors group-hover:bg-messing/60 group-focus-visible:bg-messing group-active:bg-messing" />
    </div>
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

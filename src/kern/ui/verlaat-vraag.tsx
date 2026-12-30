"use client";
import { useEffect, useRef, useState } from "react";
import { Bevestiging } from "./bevestig-knop";
import { VERLAAT_VRAAG } from "./verlaten";

/** Vraag bij weggaan zonder bewaren, in de eigen stijl (zie useVerlaatWaarschuwing). Staat één keer in de layout. */
export function VerlaatVraag() {
  const vak = useRef<HTMLDialogElement>(null);
  const [doorgaan, setDoorgaan] = useState<(() => void) | null>(null);
  useEffect(() => {
    const vraag = (e: Event) => {
      setDoorgaan(() => (e as CustomEvent<() => void>).detail);
      vak.current?.showModal();
    };
    window.addEventListener(VERLAAT_VRAAG, vraag);
    return () => window.removeEventListener(VERLAAT_VRAAG, vraag);
  }, []);
  return (
    <dialog ref={vak} aria-label="Weggaan zonder bewaren" onClose={() => setDoorgaan(null)} className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl bg-transparent text-foreground backdrop:bg-black/60">
      {doorgaan && (
        <Bevestiging
          vraag="Je wijzigingen zijn nog niet bewaard. Toch weggaan?"
          bevestigLabel="Ja, weggaan"
          onBevestig={() => {
            vak.current?.close();
            doorgaan();
          }}
          onAnnuleer={() => vak.current?.close()}
        />
      )}
    </dialog>
  );
}

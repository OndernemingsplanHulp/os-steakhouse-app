"use client";
/**
 * Automatisch bewaren van een registratie als concept, zoals bij een takenlijst: even wachten tot je
 * klaar bent met typen, één opslag tegelijk, de laatste stand wint. Pas de eerste echte wijziging
 * maakt een concept aan. Heeft een ander intussen iets bewaard, dan voegen we per veld samen; alleen
 * als jullie hetzelfde veld wijzigden, volgt een vraag (`botsing`).
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { alleVelden, passendeWaarden, type Definitie, type Waarde, type Waarden } from "@/modules/registraties/definitie";
import { slaConceptOpActie, verwijderConceptActie } from "./acties";
import { probeer, WACHTTIJD, type BewaarStatus } from "./invulbalk";
import { opschonen } from "./velden";

type Concept = { bijgewerktOp: Date } | null;
type Doel = { vestigingId: string; formulierId: string; versieId: string; datum: string };

/** Vergelijkbare tekst van een waarde; de database geeft sleutels in een andere volgorde terug. */
const tekst = (w: unknown) =>
  JSON.stringify(w, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
const verschil = (a: Waarden, b: Waarden) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => tekst(a[k]) !== tekst(b[k]));

export function useConcept(p: Doel & { definitie: Definitie; waarden: Waarden; concept: Concept }) {
  const router = useRouter();
  const [waarden, setWaarden] = useState(p.waarden);
  const [status, setStatus] = useState<BewaarStatus>(p.concept ? { soort: "bewaard", op: p.concept.bijgewerktOp } : { soort: "rust" });
  const [onrustig, setOnrustig] = useState(false);
  const [botsing, setBotsing] = useState<{ door: string; velden: string[] } | null>(null);
  const [verouderd, setVerouderd] = useState(false);

  const scherm = useRef(p.waarden); // wat er nu op het scherm staat
  const server = useRef({ waarden: opschonen(p.definitie, p.waarden), op: p.concept?.bijgewerktOp ?? null }); // wat er bewaard is
  const geblokkeerd = useRef(false); // wacht op een keuze bij een botsing
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const rij = useRef(Promise.resolve(true));

  const { vestigingId, formulierId, versieId, datum } = p;
  const [definitie] = useState(p.definitie); // vast: een nieuwe versie opent een nieuw formulier
  const open = useCallback(() => verschil(opschonen(definitie, scherm.current), server.current.waarden), [definitie]);
  const toon = useCallback((w: Waarden) => {
    scherm.current = w;
    setWaarden(w);
  }, []);

  const verstuur = useCallback(async (): Promise<boolean> => {
    while (!geblokkeerd.current && open().length > 0) {
      setStatus({ soort: "bezig" });
      const nu = opschonen(definitie, scherm.current);
      const r = await probeer(
        slaConceptOpActie({ vestigingId, formulierId, versieId, datum, waardenJson: JSON.stringify(nu), basis: server.current.op }),
      );
      if (!r.ok) {
        setStatus({ soort: "fout", fout: r.fout });
        return false;
      }
      if (!r.data.botsing) {
        const nieuw = server.current.op === null;
        server.current = { waarden: nu, op: r.data.bijgewerktOp };
        setVerouderd(r.data.verouderd);
        setStatus({ soort: "bewaard", op: r.data.bijgewerktOp });
        // Verversen opent dezelfde dag, ook na middernacht.
        if (nieuw && location.pathname.endsWith("/invullen")) history.replaceState(null, "", `?datum=${datum}`);
        break; // wat er intussen is getypt, bewaart de volgende beurt
      }
      // Een ander was eerder: neem die stand over, met onze eigen wijzigingen erbovenop.
      const ander = { ...r.data.botsing, waarden: passendeWaarden(definitie, r.data.botsing.waarden) };
      const eigen = open();
      const beide = verschil(ander.waarden, server.current.waarden).filter((k) => eigen.includes(k) && tekst(ander.waarden[k]) !== tekst(nu[k]));
      server.current = { waarden: ander.waarden, op: ander.bijgewerktOp };
      toon({ ...ander.waarden, ...Object.fromEntries(eigen.map((k) => [k, scherm.current[k]])) } as Waarden);
      if (beide.length > 0) {
        geblokkeerd.current = true;
        setBotsing({ door: ander.door, velden: beide });
      }
    }
    setOnrustig(open().length > 0);
    return !geblokkeerd.current;
  }, [vestigingId, formulierId, versieId, datum, definitie, open, toon]);

  /** Alles nu bewaren; `false` als dat niet lukt. */
  const bewaar = useCallback(() => {
    clearTimeout(timer.current);
    return (rij.current = rij.current.then(verstuur));
  }, [verstuur]);

  const zet = (sleutel: string, w: Waarde | undefined) => {
    const nieuw = { ...scherm.current };
    if (w === undefined) delete nieuw[sleutel];
    else nieuw[sleutel] = w;
    toon(nieuw);
    setOnrustig(open().length > 0);
    clearTimeout(timer.current);
    timer.current = setTimeout(bewaar, WACHTTIJD);
  };

  /** Bij een botsing: jouw invoer bewaren, of die van de ander overnemen. */
  const kies = (mijne: boolean) => {
    if (!mijne) toon(server.current.waarden);
    geblokkeerd.current = false;
    setBotsing(null);
    setStatus({ soort: "bewaard", op: server.current.op! });
    void bewaar();
  };

  const gooiWeg = async () => {
    clearTimeout(timer.current);
    await rij.current;
    const r = await probeer(verwijderConceptActie({ vestigingId, formulierId, datum }));
    if (r.ok) server.current = { waarden: opschonen(definitie, scherm.current), op: null }; // niet opnieuw bewaren bij het weggaan
    else setStatus({ soort: "fout", fout: r.fout });
    return r.ok;
  };

  // Verlaat je het scherm of de app, dan meteen bewaren. Kom je terug, dan de laatste stand ophalen.
  useEffect(() => {
    router.refresh();
    const h = () => (document.visibilityState === "visible" ? router.refresh() : void bewaar());
    document.addEventListener("visibilitychange", h);
    return () => {
      document.removeEventListener("visibilitychange", h);
      void bewaar();
    };
  }, [bewaar, router]);

  // Nieuwere stand van de server: overnemen, tenzij hier nog iets niet bewaard is.
  const op = p.concept?.bijgewerktOp.getTime() ?? 0;
  useEffect(() => {
    if (op <= (server.current.op?.getTime() ?? 0) || open().length > 0) return;
    server.current = { waarden: opschonen(definitie, p.waarden), op: new Date(op) };
    toon(p.waarden);
    setStatus({ soort: "bewaard", op: new Date(op) });
  }, [op, p.waarden, definitie, open, toon]);

  const labels = botsing && alleVelden(definitie).filter((v) => botsing.velden.includes(v.sleutel)).map((v) => v.label);
  return { waarden, zet, status, onrustig, verouderd, bewaar, gooiWeg, kies, botsing: botsing && { door: botsing.door, velden: labels!.join(", ") }, basis: () => server.current.op };
}

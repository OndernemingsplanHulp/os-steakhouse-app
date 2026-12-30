import { cn } from "@/kern/ui/utils";
import { coupureNaam, euro, toonBestuurder, toonWaarde, type Bestuurder, type Definitie, type Veld, type Waarden } from "@/modules/registraties/definitie";

/** Alleen-lezen weergave van een ingevulde registratie, met de definitie van zijn eigen versie. */
export function RegistratieWeergave({
  definitie,
  waarden,
  uitkomsten,
}: {
  definitie: Definitie;
  waarden: Waarden;
  uitkomsten: Record<string, number>;
}) {
  return (
    <div className="@container" data-testid="registratie-weergave">
    <div className="grid gap-4 @2xl:grid-cols-2">
      {definitie.secties.map((s) => (
        <section
          key={s.sleutel}
          aria-labelledby={`w-${s.sleutel}`}
          className={cn("flex flex-col gap-1 rounded-2xl bg-card p-4 sm:p-6", s.breedte === "vol" && "@2xl:col-span-2")}
        >
          <h2 id={`w-${s.sleutel}`} className="mb-2 text-xl font-semibold">
            {s.titel}
          </h2>
          <dl className="flex flex-col">
            {s.velden.map((v) => (
              <Waarde key={v.sleutel} veld={v} waarden={waarden} uitkomsten={uitkomsten} />
            ))}
          </dl>
        </section>
      ))}
    </div>
    </div>
  );
}

function Rij({ label, children, sterk }: { label: string; children: React.ReactNode; sterk?: boolean }) {
  return (
    <div className="grid gap-x-3 gap-y-1 border-t border-border py-3 first:border-t-0 sm:grid-cols-[minmax(0,14rem)_minmax(50%,1fr)]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 whitespace-pre-wrap break-words", sterk && "font-semibold")}>{children}</dd>
    </div>
  );
}

function Waarde({ veld: v, waarden, uitkomsten }: { veld: Veld; waarden: Waarden; uitkomsten: Record<string, number> }) {
  const w = waarden[v.sleutel];
  switch (v.type) {
    case "instructie":
      return null;
    case "berekend":
      return (
        <Rij label={v.label} sterk>
          {uitkomsten[v.uitkomst] === undefined ? "—" : euro(uitkomsten[v.uitkomst]!)}
        </Rij>
      );
    case "voertuigen": {
      const per = (w as Record<string, Bestuurder[]>) ?? {};
      const autos = [...new Set([...v.voertuigen, ...Object.keys(per)])].filter((a) => per[a]?.length);
      if (autos.length === 0) return <Rij label={v.label}>—</Rij>;
      return (
        <>
          {autos.map((a) => (
            <Rij key={a} label={a}>
              {per[a]!.map(toonBestuurder).join(", ")}
            </Rij>
          ))}
        </>
      );
    }
    case "notities": {
      const n = ((w as { soort: string; tekst: string }[]) ?? []).filter((x) => x.tekst.trim());
      if (n.length === 0) return <Rij label={v.label}>—</Rij>;
      return (
        <>
          {n.map((x, i) => (
            <Rij key={i} label={x.soort}>
              {x.tekst}
            </Rij>
          ))}
        </>
      );
    }
    case "aantallen": {
      const r = ((w as { naam: string; aantal: number }[]) ?? []).filter((x) => x.aantal > 0);
      if (r.length === 0) return <Rij label={v.label}>—</Rij>;
      return (
        <>
          {r.map((x) => (
            <Rij key={x.naam} label={x.naam}>
              {x.aantal}
            </Rij>
          ))}
        </>
      );
    }
    case "kastelling": {
      const t = (w as Record<string, number>) ?? {};
      const regels = v.coupures.filter((c) => t[String(c)]);
      return (
        <>
          {regels.map((c) => (
            <Rij key={c} label={coupureNaam(c)}>
              {t[String(c)]} × = {euro(c * t[String(c)]!)}
            </Rij>
          ))}
          {regels.length === 0 && <Rij label={v.label}>Niets geteld</Rij>}
        </>
      );
    }
    default:
      return <Rij label={v.label}>{toonWaarde(v, w)}</Rij>;
  }
}

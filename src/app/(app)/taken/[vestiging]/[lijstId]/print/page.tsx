import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { cn } from "@/kern/ui/utils";
import { DAGNAMEN, dagIndex, getal, perBlad, regelType, tePompen, type DagRegel, type Groep, type Regeltype, type TaakWaarden } from "@/modules/registraties/taken";
import { takenLijst } from "@/modules/registraties/taken-service";
import { dagNaam, tijd } from "../../../../registraties/weergave";
import { PrintKnop } from "./print-knop";

type Props = {
  params: Promise<{ vestiging: string; lijstId: string }>;
  searchParams: Promise<{ datum?: string; modus?: string }>;
};

/**
 * Printweergave (A4, browserprint; ook "Opslaan als PDF"): de vorm van de papieren lijst met de
 * actuele teksten en normen van de dag, leeg of zoals ingevuld. Alleen het blad wordt geprint.
 */
export default async function PrintLijst({ params, searchParams }: Props) {
  const { vestiging: code, lijstId } = await params;
  const { datum, modus } = await searchParams;
  const gebruiker = await vereisGebruiker();
  const data = await takenLijst(gebruiker.id, code, lijstId, datum);
  if (!data) return <NietGevonden />;
  const ingevuld = modus === "ingevuld";
  const w = ingevuld ? data.waarden : { regels: {} as typeof data.waarden.regels };
  const d = dagIndex(data.datum);
  const basis = `/taken/${code.toLowerCase()}/${data.lijst.id}`;
  const q = (m: string) => `?${new URLSearchParams({ ...(datum ? { datum } : {}), modus: m })}`;
  const t = data.lijst.type;
  const bladen = perBlad(data.lijst, data.regels);
  const morgen = DAGNAMEN[(d + 1) % 7]!;
  const door = data.afgerond ? `${data.afgerond.door}, ${tijd(data.afgerond.op)}` : data.concept ? `${data.concept.door} (niet afgerond)` : "";

  return (
    <div className="flex min-h-dvh flex-col bg-neutral-700 print:block print:bg-white">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 bg-background px-3 py-2 print:hidden">
        <Link href={`${basis}${datum ? `?datum=${datum}` : ""}`} aria-label="Terug" className={buttonVariants({ variant: "werkbalk", size: "icon" })}>
          <ChevronLeft aria-hidden className="size-7" strokeWidth={1.75} />
        </Link>
        <p className="mr-auto ml-1 truncate font-semibold">Printvoorbeeld · {data.lijst.naam}</p>
        <nav aria-label="Wat printen" className="flex gap-1 rounded-xl bg-card p-1">
          {[
            ["leeg", "Leeg"],
            ["ingevuld", "Zoals ingevuld"],
          ].map(([m, label]) => (
            <Link
              key={m}
              href={`${basis}/print${q(m!)}`}
              aria-current={(m === "ingevuld") === ingevuld ? "page" : undefined}
              className={cn("flex min-h-12 items-center rounded-lg px-4 text-muted-foreground", (m === "ingevuld") === ingevuld && "bg-messing/15 font-semibold text-foreground")}
            >
              {label}
            </Link>
          ))}
        </nav>
        <PrintKnop />
      </div>

      {bladen.map((blad, n) => (
        <article
          key={blad.blad}
          className={cn(
            "mx-auto my-6 min-h-[297mm] w-[210mm] max-w-full bg-white px-[15mm] py-[14mm] text-[12px] text-black shadow-xl print:m-0 print:min-h-0 print:w-auto print:p-0 print:shadow-none",
            n > 0 && "print:break-before-page",
          )}
        >
          <header className="mb-3 flex items-start justify-between gap-6 border-b-2 border-black pb-2">
            <div>
              <h1 className="text-[18px] font-bold uppercase">
                {data.lijst.naam}
                {t === "dagkaart" && ` – ${DAGNAMEN[d]}`}
              </h1>
              {data.lijst.voorMorgen && <p>Voor morgen ({morgen}) · dagkaart van {DAGNAMEN[d]}</p>}
              {bladen.length > 1 && <p>Blad {n + 1} van {bladen.length}</p>}
            </div>
            <p className="text-right text-[11px] leading-relaxed">
              OS Steakhouse {data.vestiging.naam}
              <br />
              {ingevuld ? dagNaam(data.datum) : `${dagNaam(data.datum).split(" ")[0]} ____ / ____ / ______`}
              <br />
              Ingevuld door: {ingevuld && door ? door : "________________"}
            </p>
          </header>
          {n === 0 && data.lijst.instructie && <p className="mb-3 font-semibold whitespace-pre-line">{data.lijst.instructie}</p>}
          {/* Links en rechts zoals op de oorspronkelijke papieren lijst. */}
          <div className={cn("grid items-start gap-x-[6mm]", blad.rechts.length > 0 && "grid-cols-2")}>
            {[blad.links, blad.rechts].map((kant, k) => (
              <div key={k} className="flex min-w-0 flex-col gap-4">
                {kant.map((g) => (
                  <Blok key={g.id} g={g} type={regelType(data.lijst, { groep: g.id })} kolom={g.kolom ?? data.lijst.kolom} nummers={!data.lijst.groepen?.length || !!g.nummers} morgen={morgen} regels={w.regels} />
                ))}
              </div>
            ))}
          </div>
          {n === bladen.length - 1 && (
            <section className="mt-4">
              <p className="font-bold">Toelichting</p>
              {ingevuld && w.toelichting ? (
                <p className="mt-1 whitespace-pre-line">{w.toelichting}</p>
              ) : (
                [0, 1, 2].map((x) => <div key={x} className="h-6 border-b border-neutral-500" />)
              )}
            </section>
          )}
          <footer className="mt-5 flex justify-between text-[10px] text-neutral-600">
            <span>{data.lijst.naam}</span>
            <span>Geprint uit de app van OS Steakhouse</span>
          </footer>
        </article>
      ))}
    </div>
  );
}

function Blok({ g, type: t, kolom, nummers, morgen, regels }: { g: Groep & { regels: DagRegel[] }; type: Regeltype; kolom: string; nummers: boolean; morgen: string; regels: TaakWaarden["regels"] }) {
  return (
    <div className="break-inside-avoid">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-black text-left align-bottom text-[10px] uppercase">
            {nummers && <th className="w-7 p-1">{!g.naam && "#"}</th>}
            <th className="p-1">
              {g.naam || (t === "checklist" ? "Taak" : "Product")}
              {g.voorMorgen && <span className="font-normal normal-case"> (voor {morgen})</span>}
            </th>
            {t !== "checklist" && <th className="p-1">{kolom || "Aantal"}</th>}
            {t === "bestel" && <th className={cn("p-1", g.naam ? "w-16" : "w-28")}>Bestel</th>}
            {t === "inventaris" && (
              <>
                <th className="w-20 p-1">Voorraad</th>
                <th className="w-20 p-1">Te pompen</th>
              </>
            )}
            {t !== "bestel" && <th className="w-12 p-1">{t === "inventaris" ? "Gedaan" : "Klaar"}</th>}
          </tr>
        </thead>
        <tbody>
          {g.regels.map((r, i) => {
            const x = regels[r.id];
            const pomp = tePompen(r.norm, x?.voorraad) ?? x?.tePompen;
            return (
              <tr key={r.id} className="border-b border-neutral-400 align-top">
                {nummers && <td className="p-1">{i + 1}.</td>}
                <td className="p-1">{r.tekst}</td>
                {t !== "checklist" && <td className="p-1">{r.norm}</td>}
                {t === "bestel" && <td className="p-1">{x?.bestel ?? ""}</td>}
                {t === "inventaris" && (
                  <>
                    <td className="p-1">{x?.voorraad !== undefined ? getal(x.voorraad) : ""}</td>
                    <td className="p-1">{pomp !== undefined && x ? getal(pomp) : ""}</td>
                  </>
                )}
                {t !== "bestel" && (
                  <td className="p-1">
                    <span className="inline-block size-3.5 border-[1.5px] border-black text-center text-[10px] leading-3">{x?.klaar === true ? "✓" : ""}</span>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {g.notitie && <p className="p-1 font-semibold whitespace-pre-line">{g.notitie}</p>}
    </div>
  );
}

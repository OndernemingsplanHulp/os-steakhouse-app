import Link from "next/link";
import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { datumTijd } from "@/kern/ui/datum";
import { Inhoudsvlak, TITEL } from "@/kern/ui/kop";
import { Melding } from "@/kern/ui/melding";
import { cn } from "@/kern/ui/utils";
import { registratieDetail, vandaag } from "@/modules/registraties/service";
import { Dagbalk } from "../../../../../dagbalk";
import { BalkTekst, Invulbalk } from "../../../../invulbalk";
import { RegistratiesSchil } from "../../../../registraties-schil";
import { RegistratieWeergave } from "../../../../weergave-registratie";

/** Een afgeronde registratie terugkijken: alleen-lezen, met de volledige correctiegeschiedenis. */
export default async function RegistratieDetail({
  params,
  searchParams,
}: PageProps<"/registraties/[vestiging]/[formulierId]/registratie/[registratieId]">) {
  const gebruiker = await vereisGebruiker();
  const { registratieId } = await params;
  const { afgerond } = await searchParams;
  const data = await registratieDetail(gebruiker.id, registratieId);
  if (!data) notFound();
  const basis = `/registraties/${data.vestiging.code.toLowerCase()}/${data.formulier.id}`;
  const v = data.gevraagd;
  const eerste = data.versies.at(-1)!;
  const laatste = data.versies[0]!;
  const isLaatste = laatste.id === v.id;

  return (
    <RegistratiesSchil
      gebruikerId={gebruiker.id}
      code={data.vestiging.code}
      formulier={data.formulier}
      actief="eerder"
      terug={basis}
    >
      <Inhoudsvlak className="pb-0">
        {afgerond === "1" && (
          <Melding soort="gelukt">Registratie afgerond en bewaard.</Melding>
        )}
        {/* Is een andere dag ook afgerond, dan opent het invulscherm vanzelf die registratie. */}
        <Dagbalk
          datum={data.datum}
          vandaag={vandaag()}
          basisUrl={data.formulier.verwijderd ? undefined : `${basis}/invullen`}
          zin="Je bekijkt een eerdere dag."
        />
        <h1 className={TITEL}>
          {data.formulier.naam}
          <span className="mt-2 block text-sm font-normal tracking-normal text-muted-foreground">
            {data.vestiging.naam}
          </span>
        </h1>
        {!isLaatste && (
          <Melding soort="waarschuwing">
            Je bekijkt een eerdere versie.{" "}
            <Link href={`${basis}/registratie/${laatste.id}`} className="underline">
              Naar de laatste versie
            </Link>
          </Melding>
        )}

        <div className="flex flex-col gap-4">
        <RegistratieWeergave definitie={v.definitie} waarden={v.waarden} uitkomsten={v.uitkomsten} />

        <section aria-labelledby="geschiedenis" className="rounded-2xl bg-card p-4 sm:p-6">
          <h2 id="geschiedenis" className="mb-3 text-xl font-semibold">
            Versies
          </h2>
          <ol className="flex flex-col gap-4 border-l-2 border-border pl-4">
            {data.versies.map((x) => (
              <li key={x.id} className={cn(x.id === v.id && "text-foreground")}>
                <p className="font-semibold">
                  {x.isCorrectie ? "Correctie" : "Afgerond"} · {datumTijd(x.op)}
                  {x.id !== v.id && (
                    <Link href={`${basis}/registratie/${x.id}`} className="ml-2 text-sm font-normal text-messing underline">
                      Bekijken
                    </Link>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {x.door}
                  {x.reden && <> · Reden: &ldquo;{x.reden}&rdquo;</>}
                </p>
                {x.wijzigingen.length > 0 && (
                  <ul className="mt-1 text-sm">
                    {x.wijzigingen.map((w) => (
                      <li key={w.label}>
                        {w.label}: <del className="text-muted-foreground">{w.oud}</del> → <ins className="text-messing no-underline">{w.nieuw}</ins>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted-foreground">
            Ingevuld met registratieformulier &ldquo;{v.formulierVersie.naam}&rdquo;, versie {v.formulierVersie.nummer} (gepubliceerd{" "}
            {datumTijd(v.formulierVersie.op)}).
          </p>
        </section>
        </div>
        <Invulbalk>
          <BalkTekst>
            Afgerond op {datumTijd(eerste.op)} door {eerste.door}
            {laatste.isCorrectie && ` · gecorrigeerd door ${laatste.door}`}
          </BalkTekst>
          {data.magCorrigeren && isLaatste && (
            <Link href={`${basis}/registratie/${v.id}/corrigeren`} className={buttonVariants({ variant: "outline" })}>
              Corrigeren
            </Link>
          )}
        </Invulbalk>
      </Inhoudsvlak>
    </RegistratiesSchil>
  );
}

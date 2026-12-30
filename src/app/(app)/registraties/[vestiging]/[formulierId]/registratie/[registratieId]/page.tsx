import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { datumTijd } from "@/kern/ui/datum";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { cn } from "@/kern/ui/utils";
import { registratieDetail } from "@/modules/registraties/service";
import { RegistratiesSchil } from "../../../../registraties-schil";
import { dagNaam } from "../../../../weergave";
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
  const isLaatste = data.versies[0]!.id === v.id;

  return (
    <RegistratiesSchil
      gebruikerId={gebruiker.id}
      code={data.vestiging.code}
      formulier={data.formulier}
      actief="eerder"
      terug={basis}
        acties={
          data.magCorrigeren &&
          isLaatste && (
            <Link href={`${basis}/registratie/${v.id}/corrigeren`} className={buttonVariants({ variant: "tekst" })}>
              Corrigeer
            </Link>
          )
        }
    >
      <Inhoudsvlak>
        <div className="flex w-full flex-col gap-4">
          {afgerond === "1" && (
            <p role="status" className="flex items-center gap-2 rounded-xl border border-succes/60 px-4 py-3 text-succes">
              <CircleCheck aria-hidden className="size-5" /> Registratie afgerond en opgeslagen.
            </p>
          )}
          <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[34px]">
            {data.formulier.naam}
            <span className="block text-base font-normal text-muted-foreground">
              {dagNaam(data.datum)} · {data.vestiging.naam}
            </span>
          </h1>
          {!isLaatste && (
            <p className="rounded-xl border border-waarschuwing/60 px-4 py-3 text-waarschuwing">
              Je bekijkt een eerdere versie.{" "}
              <Link href={`${basis}/registratie/${data.versies[0]!.id}`} className="underline">
                Naar de laatste versie
              </Link>
            </p>
          )}

          <RegistratieWeergave definitie={v.definitie} waarden={v.waarden} uitkomsten={v.uitkomsten} />

          <section aria-labelledby="geschiedenis" className="rounded-2xl bg-card p-4 sm:p-6">
            <h2 id="geschiedenis" className="mb-3 text-xl font-semibold">
              Geschiedenis
            </h2>
            <ol className="flex flex-col gap-4 border-l-2 border-border pl-4">
              {data.versies.map((x) => (
                <li key={x.id} className={cn(x.id === v.id && "text-foreground")}>
                  <p className="font-semibold">
                    {x.isCorrectie ? "Correctie" : "Afgerond"} · {datumTijd(x.op)}
                    {x.id !== v.id && (
                      <Link href={`${basis}/registratie/${x.id}`} className="ml-2 text-sm font-normal text-messing underline">
                        bekijken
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
              Ingevuld met formulier &ldquo;{v.formulierVersie.naam}&rdquo;, versie {v.formulierVersie.nummer} (gepubliceerd{" "}
              {datumTijd(v.formulierVersie.op)}).
            </p>
          </section>
        </div>
      </Inhoudsvlak>
    </RegistratiesSchil>
  );
}

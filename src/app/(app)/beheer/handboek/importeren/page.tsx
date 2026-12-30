import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { GeenToegangFout } from "@/kern/rechten";
import { datumTijd } from "@/kern/ui/datum";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { importOverzicht } from "@/modules/handboek/import/service";
import { Werkbalk } from "../../../werkbalk";
import { ImportScherm } from "./import-scherm";
import { PubliceerImport } from "./publiceer-import";

/** Handboek importeren uit Word (alleen beheerders, SPEC §10.1.1). */
export default async function Importeren() {
  const gebruiker = await vereisGebruiker();
  let overzicht: Awaited<ReturnType<typeof importOverzicht>>;
  try {
    overzicht = await importOverzicht(gebruiker.id);
  } catch (fout) {
    if (fout instanceof GeenToegangFout) notFound();
    throw fout;
  }

  return (
    <>
      <Werkbalk terug="/beheer/handboek" titel="Importeren" />
      <Inhoudsvlak>
        <Paginakop
          titel="Handboek importeren"
          onder={
            <p className="text-muted-foreground">
              Kies het Word-handboek. Je ziet eerst wat er verandert; er gebeurt pas iets als je op
              Importeren drukt. Nieuwe en gewijzigde pagina&apos;s komen als concept binnen.
            </p>
          }
        />

        {overzicht.publiceren.length + overzicht.overslaan.length > 0 && (
          <PubliceerImport publiceren={overzicht.publiceren} overslaan={overzicht.overslaan} />
        )}

        <ImportScherm />

        <details className="rounded-2xl bg-card p-4 sm:p-6">
          <summary className="flex min-h-12 cursor-pointer items-center font-medium">
            Hoe leest de import het document?
          </summary>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              Kop 1 wordt een hoofdstuk, Kop 2 een pagina. Kop 3 en kleiner blijven tussenkoppen op
              de pagina.
            </li>
            <li>
              Staat de naam van een vestiging in de kop, dan geldt dat deel alleen voor die
              vestiging. Zonder vestigingsnaam is het algemeen.
            </li>
            <li>Tekst direct onder een Kop 1 wordt de eerste pagina van dat hoofdstuk.</li>
            <li>
              Bij een nieuwe versie van het document worden bestaande pagina&apos;s bijgewerkt, niet
              dubbel toegevoegd. Er wordt nooit iets verwijderd.
            </li>
          </ul>
        </details>

        {overzicht.importen.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">Eerdere imports</h2>
            <ul className="flex flex-col gap-2">
              {overzicht.importen.map((i) => (
                <li
                  key={`${i.op.toISOString()}`}
                  className="rounded-xl border border-border bg-card p-4"
                >
                  <span className="font-medium">{i.bestandsnaam}</span>
                  <span className="block text-sm text-muted-foreground">
                    {datumTijd(i.op)} · {i.samenvatting.aangemaakt ?? 0} nieuw ·{" "}
                    {i.samenvatting.bijgewerkt ?? 0} bijgewerkt
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Inhoudsvlak>
    </>
  );
}

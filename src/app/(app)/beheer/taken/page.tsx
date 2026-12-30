import Link from "next/link";
import { Store } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { AFDELING_NAAM, AFDELINGEN, DAGEN, MOMENT_NAAM, TYPE_NAAM } from "@/modules/registraties/taken";
import { beheerbareLijsten } from "@/modules/registraties/taken-service";
import { BeheerLijst, type BeheerGroep } from "../beheer-lijst";
import { Werkbalk } from "../../werkbalk";
import { NieuweLijst } from "./nieuwe-lijst";

/** Beheer van Taken & checklists: per vestiging een uitklapbare regel; wie er één heeft ziet meteen de lijsten. */
export default async function TakenBeheer({ searchParams }: PageProps<"/beheer/taken">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging, toon, nieuw } = await searchParams;
  const data = await beheerbareLijsten(gebruiker.id);
  if (data.vestigingen.length === 0) {
    return (
      <>
        <Werkbalk app="/taken" terug="/beheer" titel="Taken & checklists" />
        <NietGevonden />
      </>
    );
  }
  const keuze = data.vestigingen.find((v) => v.code.toLowerCase() === vestiging);
  const hier = `/beheer/taken${keuze ? `?vestiging=${keuze.code.toLowerCase()}` : ""}`;
  const lijstenVan = (vestigingId: string): BeheerGroep[] => AFDELINGEN.map((a) => ({
    titel: AFDELING_NAAM[a],
    rijen: data.regels
      .filter((r) => r.vestigingId === vestigingId && r.afdeling === a)
      .map((r) => ({
        id: r.id,
        soort: "lijst" as const,
        naam: r.naam,
        sub: [r.type && TYPE_NAAM[r.type], r.moment && MOMENT_NAAM[r.moment]].filter(Boolean).join(" · "),
        gearchiveerd: r.gearchiveerd,
        waarschuwing: !r.gearchiveerd && r.meldingOp.length ? `Aantallen ontbreken op ${r.meldingOp.map((d) => DAGEN[d]).join(", ")}` : undefined,
        href: `/beheer/taken/${r.id}`,
        verborgen: r.verborgen,
        afvinken: r.gearchiveerd ? undefined : r.afvinken,
        magVerbergen: !r.gearchiveerd,
      })),
  }));
  const groepen: BeheerGroep[] =
    data.vestigingen.length === 1
      ? lijstenVan(data.vestigingen[0]!.id)
      : [
          {
            rijen: data.vestigingen.map((v) => {
              const aantal = data.regels.filter((r) => r.vestigingId === v.id && !r.gearchiveerd).length;
              return {
                id: v.code.toLowerCase(),
                soort: "vestiging" as const,
                naam: v.naam,
                sub: `${aantal} ${aantal === 1 ? "takenlijst" : "takenlijsten"}`,
                icoon: <Store />,
                verborgen: false,
                magVerbergen: false,
                binnen: lijstenVan(v.id),
              };
            }),
          },
        ];
  return (
    <>
      <Werkbalk app={`/taken${keuze ? `/${keuze.code.toLowerCase()}` : ""}`} terug="/beheer" titel="Taken & checklists" />
      <Inhoudsvlak>
        <Paginakop
          titel="Taken & checklists"
          acties={
            nieuw !== "1" && (
              <Link href={`${hier}${keuze ? "&" : "?"}nieuw=1`} className={buttonVariants()}>
                Nieuwe takenlijst
              </Link>
            )
          }
        />
        {/* De vestiging uit de url staat voorgekozen. */}
        {nieuw === "1" && <NieuweLijst terug={hier} vestigingen={data.vestigingen} begin={keuze?.id} />}
        <BeheerLijst
          toon={typeof toon === "string" ? toon : undefined}
          vestiging={keuze?.code.toLowerCase()}
          groepen={groepen}
          volgorde
          leeg="Er zijn nog geen takenlijsten voor deze vestiging."
        />
      </Inhoudsvlak>
    </>
  );
}

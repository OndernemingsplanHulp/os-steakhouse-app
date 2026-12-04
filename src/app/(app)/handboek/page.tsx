import Link from "next/link";
import { Settings2 } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Paginakop } from "@/kern/ui/kop";
import { Kruimelpad } from "@/kern/ui/kruimelpad";
import { StatusLabel } from "@/kern/ui/labels";
import { cn } from "@/kern/ui/utils";
import { hoofdstukken } from "@/modules/handboek/service";
import { HoofdstukIcoon } from "./icoon";

export default async function Handboek() {
  const gebruiker = await vereisGebruiker();
  const { beheerder, hoofdstukken: lijst } = await hoofdstukken(gebruiker.id);

  return (
    <main className="flex flex-col gap-6">
      <Kruimelpad stappen={[{ label: "Start", href: "/" }, { label: "Handboek" }]} />
      <Paginakop
        titel="Handboek"
        acties={
          beheerder && (
            <Link href="/handboek/hoofdstukken" className={buttonVariants({ variant: "outline" })}>
              <Settings2 aria-hidden /> Hoofdstukken beheren
            </Link>
          )
        }
      />
      {lijst.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
          {beheerder
            ? "Er zijn nog geen hoofdstukken. Maak ze aan via “Hoofdstukken beheren”."
            : "Het handboek wordt nog gevuld."}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Hoofdstukken">
          {lijst.map((h) => (
            <li key={h.id}>
              <Link
                href={`/handboek/${h.id}`}
                className={cn(
                  "flex h-full min-h-36 flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-messing/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                  h.gearchiveerd && "opacity-60",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <HoofdstukIcoon naam={h.icoon} className="size-8 text-messing" />
                  {h.gearchiveerd && <StatusLabel status="gearchiveerd" />}
                </div>
                <div>
                  <h2 className="text-lg font-semibold">{h.naam}</h2>
                  {h.omschrijving && <p className="mt-1 text-muted-foreground">{h.omschrijving}</p>}
                  <p className="mt-2 text-sm text-muted-foreground">
                    {h.aantalPaginas === 1 ? "1 pagina" : `${h.aantalPaginas} pagina's`}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

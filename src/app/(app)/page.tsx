import { vereisGebruiker } from "@/kern/auth/sessie";
import { lijstItems, vestigingenVoorBewerken } from "@/modules/proef/service";
import { NieuwItem } from "./nieuw-item";

/** TIJDELIJK (M0): proefscherm voor de autorisatieproef. Wordt in M1 het startscherm. */
export default async function Proefpagina() {
  const gebruiker = await vereisGebruiker();
  const [items, bewerkbaar] = await Promise.all([lijstItems(gebruiker.id), vestigingenVoorBewerken(gebruiker.id)]);

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Proefitems</h1>
      {items.length === 0 ? (
        <p className="text-muted-foreground">Nog geen items.</p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Proefitems">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{item.titel}</span>
                <span className="rounded-md border border-border px-2 py-1 text-sm text-muted-foreground">
                  {item.vestigingNaam}
                </span>
              </div>
              {item.bijlagen.map((b) => (
                <a key={b.id} href={`/api/proef/bijlagen/${b.id}`} className="mt-2 inline-block text-messing underline">
                  {b.bestandsnaam}
                </a>
              ))}
            </li>
          ))}
        </ul>
      )}
      {bewerkbaar.length > 0 && <NieuwItem vestigingen={bewerkbaar} />}
    </main>
  );
}

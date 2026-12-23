import { notFound } from "next/navigation";
import { Banknote, ClipboardList, NotebookPen } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { registratieVestigingen, vestigingFormulieren } from "@/modules/registraties/service";
import { BeheerKnop } from "../../beheer-knop";
import { Tegel, Tegels } from "../../tegel";
import { Werkbalk } from "../../werkbalk";

const lijn = { strokeWidth: 1.75 } as const;

function icoon(naam: string) {
  if (/kas/i.test(naam)) return <Banknote {...lijn} />;
  if (/logboek/i.test(naam)) return <NotebookPen {...lijn} />;
  return <ClipboardList {...lijn} />;
}

const STAND = { afgerond: "Vandaag afgerond", concept: "Vandaag in concept" } as const;

/** De registraties van één vestiging als tegels, met de stand van vandaag. */
export default async function VestigingRegistraties({ params }: PageProps<"/registraties/[vestiging]">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging } = await params;
  const [data, vestigingen] = await Promise.all([
    vestigingFormulieren(gebruiker.id, vestiging),
    registratieVestigingen(gebruiker.id),
  ]);
  if (!data) notFound();
  const code = data.vestiging.code.toLowerCase();

  return (
    <>
      <Werkbalk
        terug={vestigingen.length > 1 ? "/registraties" : "/"}
        titel={`Registraties · ${data.vestiging.naam}`}
        acties={data.magBeheren && <BeheerKnop href={`/beheer/registraties?vestiging=${code}`} />}
      />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 pt-6 pb-22 sm:px-12">
        <h1 className="sr-only">Registraties {data.vestiging.naam}</h1>
        {data.formulieren.length === 0 ? (
          <p className="text-center text-muted-foreground">Er zijn nog geen registraties voor deze vestiging.</p>
        ) : (
          <Tegels label="Registraties">
            {data.formulieren.map((f) => (
              <li key={f.id} className={f.verborgen ? "opacity-50" : undefined}>
                <Tegel
                  titel={f.verborgen ? `${f.naam} (verborgen)` : f.naam}
                  icoon={icoon(f.naam)}
                  href={`/registraties/${code}/${f.id}`}
                  onder={f.vandaag ? STAND[f.vandaag] : "Vandaag nog niet ingevuld"}
                />
              </li>
            ))}
          </Tegels>
        )}
      </main>
    </>
  );
}

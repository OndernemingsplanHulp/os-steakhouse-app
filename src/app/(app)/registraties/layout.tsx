import { vereisGebruiker } from "@/kern/auth/sessie";
import { magOnderdeel } from "@/kern/tegels";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "../werkbalk";

/** Verborgen onderdeel (SPEC §13.29): voor die rol ook via een directe link niet te openen. */
export default async function Layout({ children }: LayoutProps<"/registraties">) {
  const gebruiker = await vereisGebruiker();
  if (!(await magOnderdeel(gebruiker.id, "registraties"))) {
    return (
      <>
        <Werkbalk terug="/" />
        <NietGevonden />
      </>
    );
  }
  return children;
}

import { vereisGebruiker } from "@/kern/auth/sessie";
import { VerlaatVraag } from "@/kern/ui/verlaat-vraag";

/** Ingelogd deel van de app. Elk scherm tekent zijn eigen werkbalk (Apple-stijl, zie Werkbalk). */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await vereisGebruiker();
  return (
    <div className="flex min-h-dvh flex-col">
      {children}
      <VerlaatVraag />
    </div>
  );
}

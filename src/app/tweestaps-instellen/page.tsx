import { vereisGebruikerZonderTweeStaps } from "@/kern/auth/sessie";
import { Merk } from "@/kern/ui/merk";
import { TweeStapsInstellen } from "./instellen";

export default async function TweeStapsInstellenPagina() {
  await vereisGebruikerZonderTweeStaps();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-8 p-6">
      <Merk titel="Tweestapsverificatie instellen" />
      <TweeStapsInstellen />
    </main>
  );
}

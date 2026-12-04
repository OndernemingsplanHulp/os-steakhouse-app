import { Merk } from "@/kern/ui/merk";
import { Codeformulier } from "./codeformulier";

export default function TweeStaps() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-8 p-6">
      <Merk titel="Tweestapsverificatie" />
      <Codeformulier />
    </main>
  );
}

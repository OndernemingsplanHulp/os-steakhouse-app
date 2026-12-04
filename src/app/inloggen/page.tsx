import { Merk } from "@/kern/ui/merk";
import { Inlogformulier } from "./inlogformulier";
import { TestInlog } from "./testinlog";

export default function Inloggen() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-8 p-6">
      <Merk titel="Inloggen" />
      <Inlogformulier />
      {/* TIJDELIJK (testfase): nooit in een productieversie. */}
      {process.env.NODE_ENV !== "production" && <TestInlog />}
    </main>
  );
}

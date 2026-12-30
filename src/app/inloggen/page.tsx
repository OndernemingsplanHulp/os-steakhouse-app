import { Melding } from "@/kern/ui/melding";
import { Merk } from "@/kern/ui/merk";
import { Inlogformulier } from "./inlogformulier";
import { TestInlog } from "./testinlog";

export default async function Inloggen({ searchParams }: PageProps<"/inloggen">) {
  const { wachtwoord } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-8 p-6">
      <Merk titel="Inloggen" />
      {wachtwoord === "ingesteld" && <Melding soort="gelukt">Je wachtwoord is ingesteld. Log nu in met je naam en wachtwoord.</Melding>}
      <Inlogformulier />
      {/* TIJDELIJK (testfase): nooit in een productieversie. */}
      {process.env.NODE_ENV !== "production" && <TestInlog />}
    </main>
  );
}

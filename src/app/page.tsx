import Image from "next/image";

export default function Startpagina() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
      <Image src="/os-steakhouse-logo.png" alt="OS Steakhouse" width={160} height={160} priority />
      <p className="text-muted-foreground">OS Steakhouse — in opbouw</p>
    </main>
  );
}

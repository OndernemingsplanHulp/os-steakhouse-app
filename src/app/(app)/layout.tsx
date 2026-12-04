import Image from "next/image";
import Link from "next/link";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Uitloggen } from "./uitloggen";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const gebruiker = await vereisGebruiker();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="Naar het startscherm" className="rounded-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
            <Image src="/os-steakhouse-logo.png" alt="OS Steakhouse" width={48} height={48} />
          </Link>
          <span className="text-muted-foreground">{gebruiker.naam}</span>
        </div>
        <Uitloggen />
      </header>
      <div className="mx-auto w-full max-w-3xl flex-1 p-4">{children}</div>
    </div>
  );
}

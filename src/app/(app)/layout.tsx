import Image from "next/image";
import Link from "next/link";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Uitloggen } from "./uitloggen";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const gebruiker = await vereisGebruiker();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-2">
          <Link
            href="/"
            aria-label="Naar het startscherm"
            className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            <Image src="/os-steakhouse-logo.png" alt="OS Steakhouse" width={44} height={44} />
            <span className="hidden text-sm font-semibold tracking-[0.2em] uppercase sm:inline">OS Steakhouse</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">{gebruiker.naam}</span>
            <Uitloggen />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">{children}</div>
    </div>
  );
}

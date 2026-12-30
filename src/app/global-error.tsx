"use client";
import type { ErrorInfo } from "next/error";
import { Foutscherm } from "@/kern/ui/foutscherm";
import { LETTER } from "./fonts";
import "./globals.css";

/** Laatste vangnet: als ook de buitenste layout niet werkt (vervangt de hele pagina). */
export default function GlobaleFout(fout: ErrorInfo) {
  return (
    <html lang="nl" className={LETTER}>
      <body>
        <title>Er ging iets mis – OS Steakhouse</title>
        <Foutscherm {...fout} />
      </body>
    </html>
  );
}

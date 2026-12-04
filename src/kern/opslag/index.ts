import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Bestandsopslag achter een interface (SPEC §9.4). Nu: lokale map (dev/test).
 * Later: S3-compatibele implementatie met dezelfde interface. Nooit een publieke map;
 * downloaden gaat altijd via een route met rechtencontrole.
 */
export interface Opslag {
  bewaar(sleutel: string, data: Uint8Array): Promise<void>;
  lees(sleutel: string): Promise<Uint8Array>;
}

const SLEUTEL = /^[0-9a-f-]{36}$/;

function controleerSleutel(sleutel: string): string {
  if (!SLEUTEL.test(sleutel)) throw new Error("Ongeldige opslagsleutel.");
  return sleutel;
}

export function lokaleOpslag(map: string): Opslag {
  const basis = path.resolve(map);
  return {
    async bewaar(sleutel, data) {
      await mkdir(basis, { recursive: true });
      await writeFile(path.join(basis, controleerSleutel(sleutel)), data, { flag: "wx" });
    },
    async lees(sleutel) {
      return new Uint8Array(await readFile(path.join(basis, controleerSleutel(sleutel))));
    },
  };
}

export function standaardOpslag(): Opslag {
  return lokaleOpslag(process.env.OPSLAG_MAP ?? "./opslag");
}

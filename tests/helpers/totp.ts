import { createHmac } from "node:crypto";

/** Alleen voor tests: TOTP-code (RFC 6238, SHA-1, 6 cijfers, 30 s) uit een base32-geheim. */
export function totpCode(base32Geheim: string, tijdMs = Date.now()): string {
  const sleutel = base32Decode(base32Geheim);
  const teller = Buffer.alloc(8);
  teller.writeBigUInt64BE(BigInt(Math.floor(tijdMs / 1000 / 30)));
  const hmac = createHmac("sha1", sleutel).update(teller).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const getal = hmac.readUInt32BE(offset) & 0x7fffffff;
  return String(getal % 1_000_000).padStart(6, "0");
}

/** Haalt het geheim uit een otpauth://-URI. */
export function geheimUitUri(uri: string): string {
  const geheim = new URL(uri).searchParams.get("secret");
  if (!geheim) throw new Error("Geen geheim in URI.");
  return geheim;
}

function base32Decode(invoer: string): Buffer {
  const alfabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const schoon = invoer.toUpperCase().replace(/=+$/, "");
  let bits = 0;
  let waarde = 0;
  const uit: number[] = [];
  for (const teken of schoon) {
    const index = alfabet.indexOf(teken);
    if (index === -1) throw new Error("Ongeldig base32-teken.");
    waarde = (waarde << 5) | index;
    bits += 5;
    if (bits >= 8) {
      uit.push((waarde >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(uit);
}

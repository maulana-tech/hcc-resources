import { type Address, formatUnits, isAddress, parseUnits } from "viem";

/** 1234567.891 → "1.234.567,891" (format Indonesia), maksimal `maxFraction` desimal. */
export function formatAmount(value: bigint, decimals = 18, maxFraction = 4): string {
  const [whole, fraction = ""] = formatUnits(value, decimals).split(".");
  const grouped = BigInt(whole).toLocaleString("id-ID");
  const trimmed = fraction.slice(0, maxFraction).replace(/0+$/, "");
  return trimmed ? `${grouped},${trimmed}` : grouped;
}

/** Terima "1,5" atau "1.5". Kembalikan undefined kalau bukan angka positif. */
export function parseAmount(input: string, decimals = 18): bigint | undefined {
  const text = input.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(text)) return undefined;
  try {
    return parseUnits(text, decimals);
  } catch {
    return undefined;
  }
}

export function parseWhole(input: string): bigint | undefined {
  const text = input.trim();
  return /^\d+$/.test(text) ? BigInt(text) : undefined;
}

export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function asAddress(input: string): Address | undefined {
  const text = input.trim();
  return isAddress(text) ? text : undefined;
}

export const sameAddress = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

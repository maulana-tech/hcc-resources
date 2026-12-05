import { type Address, formatUnits, getAddress, isAddress, parseUnits } from "viem";

/** 1234567.891 → "1.234.567,891" (format Indonesia), maksimal `maxFraction` desimal. */
export function formatAmount(value: bigint, decimals = 18, maxFraction = 4): string {
  const [whole, fraction = ""] = formatUnits(value, decimals).split(".");
  const grouped = BigInt(whole).toLocaleString("id-ID");
  const trimmed = fraction.slice(0, maxFraction).replace(/0+$/, "");
  return trimmed ? `${grouped},${trimmed}` : grouped;
}

/** Sama dengan formatAmount, tapi tanpa pemisah ribuan: aman ditempel balik ke kolom jumlah. */
export function plainAmount(value: bigint, decimals = 18): string {
  return formatUnits(value, decimals).replace(".", ",");
}

export type AmountResult = { value?: bigint; error?: string };

/**
 * Baca jumlah yang diketik peserta.
 * "1.000" atau "1.000,5" dibaca sebagai format Indonesia (titik = ribuan),
 * selain itu satu koma atau titik dianggap tanda desimal ("1,5" = "1.5").
 */
export function readAmount(input: string, decimals = 18): AmountResult {
  let text = input.trim().replace(/\s/g, "");
  if (!text) return {};
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) text = text.replace(/\./g, "").replace(",", ".");
  else text = text.replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(text)) return { error: "Bukan angka" };
  const fraction = text.split(".")[1] ?? "";
  if (decimals === 0 && fraction.replace(/0+$/, "")) return { error: "Harus bilangan bulat" };
  if (fraction.length > decimals && fraction.slice(decimals).replace(/0+$/, "")) return { error: `Maksimal ${decimals} angka desimal` };
  try {
    const value = parseUnits(text, decimals);
    if (value === 0n) return { error: "Harus lebih dari 0" };
    return { value };
  } catch {
    return { error: "Bukan angka" };
  }
}

/** Untuk kompatibilitas: jumlah positif atau undefined. */
export function parseAmount(input: string, decimals = 18): bigint | undefined {
  return readAmount(input, decimals).value;
}

export function parseWhole(input: string): bigint | undefined {
  return readAmount(input, 0).value;
}

export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export type AddressResult = { address?: Address; error?: string; partial?: boolean };

/** Periksa alamat yang diketik peserta dan jelaskan masalahnya dalam bahasa Indonesia. */
export function readAddress(input: string): AddressResult {
  const text = input.trim();
  if (!text) return {};
  if (!/^0x/i.test(text)) return { error: "Alamat harus diawali 0x" };
  const body = text.slice(2);
  if (/[^0-9a-fA-F]/.test(body)) return { error: "Ada karakter selain 0-9 dan a-f" };
  if (body.length < 40) return { partial: true, error: `Kurang panjang: perlu 40 karakter setelah 0x (sekarang ${body.length})` };
  if (body.length > 40) return { error: `Terlalu panjang: perlu 40 karakter setelah 0x (sekarang ${body.length})` };
  if (!isAddress(text)) return { error: "Huruf besar/kecil tidak cocok (checksum salah). Salin ulang dari sumbernya." };
  return { address: getAddress(text) };
}

export function asAddress(input: string): Address | undefined {
  return readAddress(input).address;
}

export const sameAddress = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

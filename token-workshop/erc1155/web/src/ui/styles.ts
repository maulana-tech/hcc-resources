// Kosakata kontrol dari dashboard Zua. Warna diambil dari token --dash-* di
// index.css, jadi semua kelas berjalan di mode terang dan gelap.
// Bentuknya biner: kontrol berbentuk pil, panel dan sel bersudut tajam.

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--dash-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--dash-bg)";

const buttonBase = `inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[13px] font-semibold tracking-[0.08em] whitespace-nowrap uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4 ${focusRing}`;

/** Pil tinta pekat dengan teks kertas. */
export const buttonPrimary = `${buttonBase} bg-(--dash-fg) text-(--dash-surface) hover:opacity-85`;

/** Pil bergaris tipis yang terisi tinta saat di-hover. */
export const buttonSecondary = `${buttonBase} border border-(--dash-line-strong) text-(--dash-fg) hover:border-(--dash-fg) hover:bg-(--dash-fg) hover:text-(--dash-surface)`;

export const iconButton = `flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-(--dash-fg)/60 transition-colors hover:bg-(--dash-tint) hover:text-(--dash-fg) disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4 ${focusRing}`;

export const field =
  "h-10 w-full min-w-0 rounded-(--dash-radius-sm) border border-(--dash-line-strong) bg-(--dash-bg) px-3 text-sm text-(--dash-fg) placeholder:text-(--dash-fg)/40 outline-none transition-colors focus-visible:border-(--dash-fg) focus-visible:ring-2 focus-visible:ring-(--dash-fg)/15 disabled:opacity-50";

export const inset =
  "rounded-(--dash-radius-sm) border border-(--dash-line) bg-(--dash-tint)";

export const chip =
  "inline-flex items-center gap-1.5 rounded-full border border-(--dash-line-strong) px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase text-(--dash-ash)";

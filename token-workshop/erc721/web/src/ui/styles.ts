// Kosakata kontrol dari dashboard Zua. Warna diambil dari token --dash-* di
// index.css, jadi semua kelas berjalan di mode terang dan gelap.
// Bentuknya biner: kontrol berbentuk pil, panel dan sel bersudut tajam.

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--dash-fg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--dash-bg)";

// aria-disabled = "belum siap" (tombol tetap bisa difokus dan alasannya terbaca).
// disabled asli hanya dipakai saat transaksi sedang berjalan.
const buttonBase = `inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[13px] font-semibold tracking-[0.08em] whitespace-nowrap uppercase transition-colors disabled:cursor-wait disabled:opacity-70 aria-disabled:cursor-not-allowed aria-disabled:border aria-disabled:border-dashed aria-disabled:border-(--dash-line-strong) aria-disabled:bg-transparent aria-disabled:text-(--dash-ash) aria-disabled:hover:bg-transparent aria-disabled:hover:text-(--dash-ash) aria-disabled:hover:opacity-100 [&_svg]:size-4 ${focusRing}`;

/** Pil tinta pekat dengan teks kertas. */
export const buttonPrimary = `${buttonBase} bg-(--dash-fg) text-(--dash-surface) hover:opacity-85`;

/** Pil bergaris tipis yang terisi tinta saat di-hover. */
export const buttonSecondary = `${buttonBase} border border-(--dash-line-strong) text-(--dash-fg) hover:border-(--dash-fg) hover:bg-(--dash-fg) hover:text-(--dash-surface)`;

/** Pil bergaris merah untuk aksi yang mencabut atau menghapus. */
export const buttonDanger = `${buttonBase} border border-(--err)/40 text-(--err) hover:border-(--err) hover:bg-(--err) hover:text-(--dash-surface)`;

export const iconButton = `flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-(--dash-fg)/60 transition-colors hover:bg-(--dash-tint) hover:text-(--dash-fg) disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4 ${focusRing}`;

export const field =
  "h-10 w-full min-w-0 rounded-(--dash-radius-sm) border border-(--dash-line-strong) bg-(--dash-bg) px-3 text-sm text-(--dash-fg) placeholder:text-(--dash-fg)/40 outline-none transition-colors hover:border-(--dash-fg)/40 focus-visible:border-(--dash-fg) focus-visible:ring-2 focus-visible:ring-(--signal)/40 aria-invalid:border-(--err) aria-invalid:focus-visible:ring-(--err)/25 disabled:opacity-50";

export const inset = "rounded-(--dash-radius-sm) border border-(--dash-line) bg-(--dash-tint)";

export const chip =
  "inline-flex items-center gap-1.5 rounded-full border border-(--dash-line-strong) px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase text-(--dash-ash)";

/** Pil kecil yang bisa diklik, misalnya pilihan cepat alamat. */
export const pill = `inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-(--dash-line-strong) px-3 text-xs font-semibold text-(--dash-ash) transition-colors hover:border-(--dash-fg) hover:text-(--dash-fg) aria-pressed:border-(--dash-fg) aria-pressed:bg-(--dash-fg) aria-pressed:text-(--dash-surface) disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-(--dash-line-strong) disabled:hover:text-(--dash-ash) ${focusRing}`;

/** Panel melayang untuk menu dan daftar pilihan (base-ui). */
export const popup =
  "z-50 rounded-xl bg-(--dash-surface) p-1.5 text-(--dash-fg) shadow-[0_16px_40px_rgb(21_19_16/0.16)] ring-1 ring-(--dash-line-strong) outline-none origin-(--transform-origin) transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0";

export const menuItem =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none select-none data-highlighted:bg-(--dash-tint) data-disabled:cursor-not-allowed data-disabled:opacity-50";

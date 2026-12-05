// Salin ABI dari hasil `forge build` (../out) ke src/abi.ts.
// Kalau ../out belum ada, src/abi.ts yang sudah di-commit tetap dipakai.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const { contract } = JSON.parse(readFileSync(join(web, "workshop.config.json"), "utf8"));
const artifact = join(web, "..", "out", `${contract}.sol`, `${contract}.json`);

if (!existsSync(artifact)) {
  console.log(`[sync-abi] ${artifact} belum ada, memakai src/abi.ts yang tersimpan. Jalankan \`forge build\` untuk memperbarui.`);
  process.exit(0);
}

const { abi } = JSON.parse(readFileSync(artifact, "utf8"));
const target = join(web, "src", "abi.ts");
const next = `// Dibuat otomatis oleh scripts/sync-abi.mjs dari ../out/${contract}.sol/${contract}.json.\n// Jangan diedit manual: jalankan \`forge build\` lalu \`npm run sync-abi\`.\nexport const abi = ${JSON.stringify(abi, null, 2)} as const;\n`;
const current = existsSync(target) ? readFileSync(target, "utf8") : "";
if (current !== next) {
  writeFileSync(target, next);
  console.log(`[sync-abi] src/abi.ts diperbarui dari ${contract}.`);
}

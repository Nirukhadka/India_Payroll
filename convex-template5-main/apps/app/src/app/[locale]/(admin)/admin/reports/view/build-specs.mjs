// Merges docs/greythr-parity/report-specs/*.json (except _todo.json) into ./specs.json.
// Re-run whenever new specs land: node build-specs.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const specDir = resolve(here, "../../../../../../../../../../docs/greythr-parity/report-specs");
const specs = {};
for (const file of readdirSync(specDir).sort()) {
  if (!file.endsWith(".json") || file.startsWith("_")) continue;
  try {
    const spec = JSON.parse(readFileSync(join(specDir, file), "utf8"));
    const id = spec.id ?? file.replace(/\.json$/, "");
    specs[id] = { ...spec, id, fields: spec.fields ?? [], options: spec.options ?? [] };
  } catch (err) {
    console.warn(`skipped ${file}: ${err.message}`);
  }
}
writeFileSync(join(here, "specs.json"), `${JSON.stringify(specs, null, 1)}\n`);
console.log(`specs.json: ${Object.keys(specs).length} report spec(s) from ${specDir}`);

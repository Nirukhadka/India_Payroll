import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const manifests = [
  "package.json",
  "apps/app/package.json",
  "apps/web/package.json",
  "packages/backend/package.json",
  "packages/ui/package.json",
];

const components = [];
const seen = new Set();

for (const rel of manifests) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  const pkg = JSON.parse(fs.readFileSync(full, "utf8"));
  for (const [scope, deps] of [
    ["required", pkg.dependencies || {}],
    ["optional", pkg.devDependencies || {}],
  ]) {
    for (const [name, version] of Object.entries(deps)) {
      const key = `${name}@${version}`;
      if (seen.has(key)) continue;
      seen.add(key);
      components.push({
        type: "library",
        name,
        version: String(version),
        scope,
        purl: `pkg:npm/${name.replace("@", "%40")}@${String(version).replace(/^[\^~]/, "")}`,
      });
    }
  }
}

const sbom = {
  bomFormat: "CycloneDX",
  specVersion: "1.5",
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    component: {
      type: "application",
      name: "indiapay-monorepo",
      version: "0.1.0",
    },
  },
  components,
};

fs.mkdirSync(path.join(root, "security-audit"), { recursive: true });
const outPath = path.join(root, "security-audit", "sbom-cyclonedx.json");
fs.writeFileSync(outPath, JSON.stringify(sbom, null, 2));
console.log(`Generated ${outPath} with ${components.length} components`);

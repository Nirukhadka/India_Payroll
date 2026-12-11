const fs = require("fs");
const path = require("path");

const target = path.resolve(
  __dirname,
  "../node_modules/@opennextjs/aws/dist/overrides/converters/edge.js"
);
if (!fs.existsSync(target)) {
  console.error("[patch-opennext-edge] Target not found:", target);
  process.exit(1);
}

let content = fs.readFileSync(target, "utf8");
const originalLine =
  'headers.set(key, Array.isArray(value) ? value.join(",") : value);';
const patchedBlock = `if (key.toLowerCase() === "set-cookie" && Array.isArray(value)) {
                for (const cookie of value) {
                    headers.append("set-cookie", cookie);
                }
            }
            else {
                headers.set(key, Array.isArray(value) ? value.join(",") : value);
            }`;

if (content.includes('key.toLowerCase() === "set-cookie"')) {
  console.log("[patch-opennext-edge] Already patched.");
  process.exit(0);
}

if (!content.includes(originalLine)) {
  console.error("[patch-opennext-edge] Expected line not found in edge.js");
  process.exit(1);
}

content = content.replace(originalLine, patchedBlock);
fs.writeFileSync(target, content, "utf8");
console.log(
  "[patch-opennext-edge] Successfully patched @opennextjs/aws edge converter for multi-cookie Set-Cookie headers."
);

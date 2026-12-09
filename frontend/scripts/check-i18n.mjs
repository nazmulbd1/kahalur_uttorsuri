import fs from "node:fs";
import path from "node:path";

function flattenKeys(obj, prefix = "") {
  const keys = [];
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return keys;
  for (const [key, val] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      keys.push(...flattenKeys(val, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

export function checkI18nParity(baseDir = process.cwd()) {
  const enPath = path.join(baseDir, "messages", "en.json");
  const bnPath = path.join(baseDir, "messages", "bn.json");

  if (!fs.existsSync(enPath) || !fs.existsSync(bnPath)) {
    console.warn("[i18n warning] messages/en.json or messages/bn.json not found.");
    return;
  }

  const en = JSON.parse(fs.readFileSync(enPath, "utf8"));
  const bn = JSON.parse(fs.readFileSync(bnPath, "utf8"));

  const requiredNamespaces = [
    "common",
    "nav",
    "home",
    "posts",
    "join",
    "auth",
    "chat",
    "admin",
    "errors",
    "email",
  ];

  for (const ns of requiredNamespaces) {
    if (!(ns in en)) console.warn(`[i18n warning] Missing namespace "${ns}" in messages/en.json`);
    if (!(ns in bn)) console.warn(`[i18n warning] Missing namespace "${ns}" in messages/bn.json`);
  }

  const enKeys = new Set(flattenKeys(en));
  const bnKeys = new Set(flattenKeys(bn));

  const missingInBn = [...enKeys].filter((k) => !bnKeys.has(k));
  const missingInEn = [...bnKeys].filter((k) => !enKeys.has(k));

  if (missingInBn.length > 0) {
    console.warn(
      `[i18n warning] Keys present in en.json but missing in bn.json (${missingInBn.length}):\n  - ${missingInBn.join("\n  - ")}`
    );
  }
  if (missingInEn.length > 0) {
    console.warn(
      `[i18n warning] Keys present in bn.json but missing in en.json (${missingInEn.length}):\n  - ${missingInEn.join("\n  - ")}`
    );
  }
  if (missingInBn.length === 0 && missingInEn.length === 0) {
    console.log(`[i18n] All ${enKeys.size} translation keys match between en.json and bn.json.`);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("check-i18n.mjs")) {
  checkI18nParity();
}

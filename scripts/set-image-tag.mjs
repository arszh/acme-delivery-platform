import fs from "node:fs";
import path from "node:path";

const [environment, repository, tag] = process.argv.slice(2);

if (!["dev", "stage", "prod"].includes(environment)) {
  console.error("ENV must be one of: dev, stage, prod");
  process.exit(1);
}

if (!repository || !tag) {
  console.error("Usage: node scripts/set-image-tag.mjs <env> <repository> <tag>");
  process.exit(1);
}

const valuesFile = path.join("helm", "app", `values-${environment}.yaml`);
const original = fs.readFileSync(valuesFile, "utf8");

let updated = original.replace(/^  repository: .+$/m, `  repository: ${repository}`);
updated = updated.replace(/^  tag: .+$/m, `  tag: "${tag}"`);

if (updated === original) {
  console.error(`No image fields were updated in ${valuesFile}`);
  process.exit(1);
}

fs.writeFileSync(valuesFile, updated);
console.log(`Updated ${valuesFile} to ${repository}:${tag}`);

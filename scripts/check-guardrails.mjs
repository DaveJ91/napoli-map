// Fails CI if user-facing source copy contains an em dash (U+2014)
// or if the Inter font is loaded from index.html or any stylesheet.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname, relative } from "node:path";

const EM_DASH = "\u2014";
const TEXT_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".html", ".json", ".svg", ".webmanifest", ".md"]);
const roots = ["src", "index.html", "public"];
const problems = [];

function walk(p, out) {
  let st;
  try { st = statSync(p); } catch { return; }
  if (st.isDirectory()) {
    for (const name of readdirSync(p)) walk(join(p, name), out);
  } else if (TEXT_EXT.has(extname(p))) {
    out.push(p);
  }
}

const files = [];
for (const r of roots) walk(r, files);

// Inter as a font: "Inter" in a font-family declaration, a Google Fonts
// family=Inter parameter, an @fontsource/inter import, or a file named Inter*.
const interPatterns = [
  /font-family\s*:[^;{}]*\bInter\b/i,
  /family=Inter\b/i,
  /@fontsource(-variable)?\/inter\b/i,
  /\bInter(\+|:|-Variable|\.woff|\.ttf|\.otf)/,
];

for (const f of files) {
  const text = readFileSync(f, "utf8");
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.includes(EM_DASH)) {
      problems.push(relative(".", f) + ":" + (i + 1) + " em dash (U+2014) in source copy: " + line.trim().slice(0, 120));
    }
  });
  const isStyle = f === "index.html" || extname(f) === ".css" || extname(f) === ".html";
  if (isStyle) {
    lines.forEach((line, i) => {
      if (interPatterns.some((re) => re.test(line))) {
        problems.push(relative(".", f) + ":" + (i + 1) + " Inter font loaded: " + line.trim().slice(0, 120));
      }
    });
  }
}

if (problems.length) {
  console.error("Guardrail check failed:");
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}
console.log("Guardrail check passed: no em dashes in source copy, Inter font not loaded (" + files.length + " files scanned).");

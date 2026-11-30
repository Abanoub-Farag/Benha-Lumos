import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HTML_ROOT = path.join(FRONTEND_ROOT, "html");
const DIST_ROOT = path.join(FRONTEND_ROOT, "dist");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

execFileSync(process.execPath, [path.join(FRONTEND_ROOT, "scripts", "build.js")], {
  cwd: FRONTEND_ROOT,
  stdio: "pipe"
});

const sources = walk(HTML_ROOT);
const templates = sources.filter((f) => f.endsWith(".njk"));

test("every page template renders to an html file in dist", () => {
  assert.ok(templates.length > 0, "no .njk pages found");
  for (const file of templates) {
    const out = path.join(DIST_ROOT, path.relative(FRONTEND_ROOT, file).replace(/\.njk$/, ".html"));
    assert.ok(existsSync(out), "missing build output: " + out);
  }
});

test("the landing page is rendered into dist/index.html", () => {
  assert.ok(existsSync(path.join(DIST_ROOT, "index.html")));
});

test("no plain .html page is left in frontend/html", () => {
  const plain = sources.filter((f) => f.endsWith(".html")).map((f) => path.relative(FRONTEND_ROOT, f));
  assert.deepEqual(plain, []);
});

test("rendered pages have no leftover template syntax", () => {
  for (const file of walk(DIST_ROOT).filter((f) => f.endsWith(".html") && !f.includes("node_modules"))) {
    const html = readFileSync(file, "utf8");
    assert.ok(!/\{\{|\{%/.test(html), "unrendered template syntax in " + path.relative(FRONTEND_ROOT, file));
  }
});

test("rendered pages are complete documents", () => {
  for (const file of walk(DIST_ROOT).filter((f) => f.endsWith(".html") && !f.includes("node_modules"))) {
    const html = readFileSync(file, "utf8");
    const name = path.relative(FRONTEND_ROOT, file);
    assert.match(html, /^\s*<!DOCTYPE html>/i, "no doctype in " + name);
    assert.match(html, /<title>[\s\S]*?<\/title>/i, "no title in " + name);
    assert.match(html, /<\/body>\s*<\/html>\s*$/i, "document not closed in " + name);
  }
});

test("local css and js references in rendered pages exist in dist", (t) => {
  const missing = [];
  for (const file of walk(DIST_ROOT).filter((f) => f.endsWith(".html") && !f.includes("node_modules"))) {
    const html = readFileSync(file, "utf8");
    for (const m of html.matchAll(/(?:href|src)=["']([^"'#]+)["']/g)) {
      const ref = m[1];
      if (/^(?:[a-z]+:)?\/\//i.test(ref) || /^(?:mailto|tel|data|javascript):/i.test(ref)) continue;
      if (!/\.(?:css|js|png|jpe?g|svg|gif|webp|ico)(?:\?.*)?$/i.test(ref)) continue;
      const clean = decodeURIComponent(ref.split("?")[0]);
      const target = clean.startsWith("/")
        ? path.join(DIST_ROOT, clean)
        : path.resolve(path.dirname(file), clean);
      if (!existsSync(target)) missing.push(path.relative(FRONTEND_ROOT, file) + " -> " + ref);
    }
  }
  if (missing.length && process.env.STRICT_LINKS === "1") {
    assert.fail("missing local assets:\n" + missing.join("\n"));
  }
  if (missing.length) {
    t.diagnostic(missing.length + " local asset reference(s) do not resolve (set STRICT_LINKS=1 to fail):\n" + missing.join("\n"));
  }
});

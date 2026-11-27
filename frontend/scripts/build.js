import nunjucks from "nunjucks";
import {
  access,
  cp,
  copyFile,
  mkdir,
  readdir,
  rm,
  writeFile
} from "node:fs/promises";

import path from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const HTML_ROOT = path.join(FRONTEND_ROOT, "html");
const TEMPLATES_ROOT = path.join(FRONTEND_ROOT, "templates");
const DIST_ROOT = path.join(FRONTEND_ROOT, "dist");

const PAGE_CONTEXTS = {
  "dashboard/dashboard.njk": {
    role: "user",
    activePage: "dashboard"
  },
  "dashboard/admin-dashboard.njk": {
    role: "admin",
    activePage: "dashboard"
  }
};

const STATIC_DIRECTORIES = [
  "css",
  "js",
  "images",
  "assets"
];

const env = nunjucks.configure(
  [TEMPLATES_ROOT, FRONTEND_ROOT],
  {
    autoescape: true,
    noCache: true
  }
);

function toPosixPath(value) {
  return value.split(path.sep).join("/");
}

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function copyStaticFiles() {
  for (const directory of STATIC_DIRECTORIES) {
    const source = path.join(FRONTEND_ROOT, directory);

    if (!(await exists(source))) {
      continue;
    }

    await cp(source, path.join(DIST_ROOT, directory), {
      recursive: true
    });

    console.log(`Copied: ${directory}`);
  }

  const indexFile = path.join(FRONTEND_ROOT, "index.html");

  if (await exists(indexFile)) {
    await copyFile(indexFile, path.join(DIST_ROOT, "index.html"));
  }

  // Transitional compatibility for existing pages that reference
  // frontend/node_modules/bootstrap directly.
  const bootstrapDist = path.join(
    FRONTEND_ROOT,
    "node_modules",
    "bootstrap",
    "dist"
  );

  if (await exists(bootstrapDist)) {
    await cp(
      bootstrapDist,
      path.join(DIST_ROOT, "node_modules", "bootstrap", "dist"),
      { recursive: true }
    );
  }
}

async function processHtmlDirectory(sourceDirectory) {
  const entries = await readdir(sourceDirectory, {
    withFileTypes: true
  });

  for (const entry of entries) {
    const sourcePath = path.join(sourceDirectory, entry.name);

    if (entry.isDirectory()) {
      await processHtmlDirectory(sourcePath);
      continue;
    }

    const relativePath = path.relative(FRONTEND_ROOT, sourcePath);
    const relativeOutputPath = relativePath.replace(/\.njk$/, ".html");
    const outputPath = path.join(DIST_ROOT, relativeOutputPath);

    await mkdir(path.dirname(outputPath), {
      recursive: true
    });

    if (entry.name.endsWith(".njk")) {
      const templateName = toPosixPath(relativePath);
      const pageKey = toPosixPath(
        path.relative(HTML_ROOT, sourcePath)
      );

      const context = PAGE_CONTEXTS[pageKey] || {};
      const rendered = env.render(templateName, context);

      await writeFile(outputPath, rendered, "utf-8");

      console.log(`Rendered: ${relativeOutputPath}`);
      continue;
    }

    await copyFile(sourcePath, outputPath);
  }
}

async function build() {
  try {
    await rm(DIST_ROOT, {
      recursive: true,
      force: true
    });

    await mkdir(DIST_ROOT, {
      recursive: true
    });

    await copyStaticFiles();
    await processHtmlDirectory(HTML_ROOT);

    console.log("\nFrontend build completed successfully.");
    console.log(`Output: ${DIST_ROOT}`);
  } catch (error) {
    console.error("\nFrontend build failed:");
    console.error(error);
    process.exitCode = 1;
  }
}

await build();
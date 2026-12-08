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

// ==========================================
// PATHS
// ==========================================

const FRONTEND_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const HTML_ROOT = path.join(FRONTEND_ROOT, "html");
const TEMPLATES_ROOT = path.join(FRONTEND_ROOT, "templates");
const DIST_ROOT = path.join(FRONTEND_ROOT, "dist");
// ==========================================
// PAGE CONTEXTS
// ==========================================

const PAGE_CONTEXTS = {
  // USER DASHBOARD
  "dashboard/dashboard.njk": {
    role: "user",
    activePage: "dashboard"
  },

  // ADMIN DASHBOARD
  "dashboard/admin-dashboard.njk": {
    role: "admin",
    activePage: "dashboard"
  },

  // ADMIN MANAGE USERS
  "dashboard/manage-users.njk": {
    role: "admin",
    activePage: "users"
  },

  // USER CAMPAIGNS
  "donations/campaigns.njk": {
    role: "user",
    activePage: "campaigns"
  },

  "donations/campaign-details.njk": {
    role: "user",
    activePage: "campaigns"
  },

  // ADMIN CAMPAIGNS
  "donations/manage-campaigns.njk": {
    role: "admin",
    activePage: "campaigns"
  },

  "donations/create-campaign.njk": {
    role: "admin",
    activePage: "campaigns"
  },

  // USER DONATIONS
  "donations/donations.njk": {
    role: "user",
    activePage: "donations"
  },

  "donations/money-donation.njk": {
    role: "user",
    activePage: "donations"
  },

  "donations/review-donation.njk": {
    role: "user",
    activePage: "donations"
  },

  "donations/my-donations.njk": {
    role: "user",
    activePage: "donations"
  },

  "donations/clothes-donation.njk": {
    role: "user",
    activePage: "donations"
  },
  // USER REQUESTS
  "requests/Browse-Requests.njk": {
    role: "user",
    activePage: "help-requests"
  },

  "requests/Create-Request.njk": {
    role: "user",
    activePage: "help-requests"
  },

  "requests/users-manage.njk": {
    role: "user",
    activePage: "help-requests"
  },

  // ADMIN REQUESTS
  "requests/Manage-Help-Requests-Dynamic.njk": {
    role: "admin",
    activePage: "requests"
  },
  "requests/admin-manage.njk": {
    role: "admin",
    activePage: "requests"
  },

  // PUBLIC HOME
  "public pages/lumos-home.njk": {
    role: "user",
    activePage: ""
  },

  // ADMIN DONATIONS
  "donations/manage-donations.njk": {
    role: "admin",
    activePage: "donations"
  },
  // ADMIN VOLUNTEER
  "volunter/Lumos-Manage-Volunteer-Opportunities.njk": {
    role: "admin",
    activePage: "volunteer"
  },
  // USER VOLUNTEER
  "volunter/volunteer-details.njk": {
    role: "user",
    activePage: "volunteer"
  },
  "volunter/Lumos-Volunteer-Opportunities.njk": {
    role: "user",
    activePage: "volunteer"
  },
  // ADMIN PROFILE
  "profile/admin-profile.njk": {
    role: "admin",
    activePage: "profile"
  },
  // SHARED NOTIFICATIONS
  "notifications.njk": {
    role: "shared",
    activePage: "notifications"
  },
  "profile/profile.njk": {
    role: "user",
    activePage: "profile"
  }
};
// ==========================================
// STATIC DIRECTORIES
// ==========================================

const STATIC_DIRECTORIES = [
  "css",
  "js",
  "images",
  "assets"
];

// ==========================================
// NUNJUCKS
// ==========================================

const env = nunjucks.configure(
  [TEMPLATES_ROOT, FRONTEND_ROOT],
  {
    autoescape: true,
    noCache: true
  }
);

// ==========================================
// HELPERS
// ==========================================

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

// ==========================================
// COPY STATIC FILES
// ==========================================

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
    await copyFile(
      indexFile,
      path.join(DIST_ROOT, "index.html")
    );
  }

  // Bootstrap compatibility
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

// ==========================================
// GET PAGE CONTEXT
// ==========================================

function getPageContext(pageKey) {
  const context = PAGE_CONTEXTS[pageKey];

  if (context) {
    return context;
  }

  // Do not silently assign an unknown page to user/admin.
  console.warn(`WARNING: No PAGE_CONTEXT configured for: ${pageKey}`);

  return {
    role: "user",
    activePage: ""
  };
}

// ==========================================
// PROCESS HTML DIRECTORY
// ==========================================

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

    const relativePath = path.relative(
      FRONTEND_ROOT,
      sourcePath
    );

    const relativeOutputPath = relativePath.replace(
      /\.njk$/,
      ".html"
    );

    const outputPath = path.join(
      DIST_ROOT,
      relativeOutputPath
    );

    await mkdir(path.dirname(outputPath), {
      recursive: true
    });

    if (entry.name.endsWith(".njk")) {
      const templateName = toPosixPath(relativePath);

      const pageKey = toPosixPath(
        path.relative(HTML_ROOT, sourcePath)
      );

      const context = getPageContext(pageKey);

      let rendered;

      try {
        rendered = env.render(templateName, context);
      } catch (error) {
        throw new Error(
          `Failed to render template: ${templateName}\n${error.message}`,
          { cause: error }
        );
      }

      if (typeof rendered !== "string") {
        throw new TypeError(
          `Template returned invalid content: ${templateName}. Type: ${typeof rendered}`
        );
      }

      await writeFile(outputPath, rendered, "utf-8");

      console.log(
        `Rendered: ${relativeOutputPath} [${context.role}]`
      );

      continue;
    }

    await copyFile(sourcePath, outputPath);
  }
}
// ==========================================
// BUILD
// ==========================================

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

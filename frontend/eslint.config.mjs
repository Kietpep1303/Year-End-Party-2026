import { readdirSync } from "node:fs";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Import boundaries from docs/convention.md, enforced so a wrong-direction import fails `npm run lint`.
// Features are read from disk, so a new folder under src/features is covered automatically.
const features = readdirSync("./src/features", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const sharedFolders = ["components", "config", "hooks", "lib", "types"].map(
  (folder) => `./src/${folder}`,
);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            // A feature never imports another feature. Compose them in app/ instead.
            ...features.map((feature) => ({
              target: `./src/features/${feature}`,
              from: "./src/features",
              except: [`./${feature}`],
              message: "A feature must not import another feature. Compose features in src/app.",
            })),
            // One-way flow: shared -> features -> app.
            {
              target: "./src/features",
              from: "./src/app",
              message: "features/ must not import from app/.",
            },
            {
              target: sharedFolders,
              from: ["./src/features", "./src/app"],
              message: "Shared code (components, config, hooks, lib, types) must not import features/ or app/.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;

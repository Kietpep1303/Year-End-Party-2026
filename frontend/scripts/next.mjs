// Runs `next dev` or `next start` on the port set in the env files (PORT, 3001 by default).
// Next itself cannot take PORT from .env: it starts the server before it loads the env files, so they are
// loaded here first, the same way Next does (.env, .env.local, .env.development...).
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

import nextEnv from "@next/env";

const DEFAULT_PORT = "3001";

const [command, ...args] = process.argv.slice(2);
nextEnv.loadEnvConfig(process.cwd(), command === "dev");

const port = process.env.PORT || DEFAULT_PORT;
const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");

const child = spawn(process.execPath, [nextBin, command, "--port", port, ...args], { stdio: "inherit" });
child.on("exit", (code, signal) => (signal ? process.kill(process.pid, signal) : process.exit(code ?? 0)));

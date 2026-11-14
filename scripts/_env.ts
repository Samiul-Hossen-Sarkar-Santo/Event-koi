/**
 * Loads .env.local and .env for CLI scripts (Next.js does this automatically for the app).
 * Existing environment variables always win.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

// ENV_FILE=.env.vercel picks one file instead (used to run a script against production).
const envFiles = process.env.ENV_FILE ? [process.env.ENV_FILE] : [".env.local", ".env"];
for (const file of envFiles) {
  const p = path.join(process.cwd(), file);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!m || line.trim().startsWith("#")) continue;
    let value = m[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

export function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : "true";
}

/**
 * Runs once when the server starts. In production it prints any configuration
 * problem (placeholder addresses, missing email or image settings) to the host's
 * logs, so a half-configured deploy is obvious instead of failing quietly later.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { checkLaunchConfig } = await import("./server/launch-check");
  const issues = checkLaunchConfig();
  for (const i of issues) {
    const line = `[config] ${i.level.toUpperCase()} ${i.key}: ${i.message}`;
    if (i.level === "error") console.error(line);
    else console.warn(line);
  }
  if (!issues.length) console.info("[config] Production configuration looks complete.");
}

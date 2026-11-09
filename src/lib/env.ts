/**
 * Safe environment variable accessor for Cloudflare Workers (OpenNext) & Node.js
 */
export function getEnv(key: string, fallback: string = ""): string {
  // 1. Process environment (Node / Next.js / OpenNext init)
  if (process.env[key]) {
    return process.env[key]!;
  }

  // 2. OpenNext Cloudflare Context (Worker bindings/vars)
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getCloudflareContext } = require("@opennextjs/cloudflare");
    const ctx = getCloudflareContext();
    if (ctx?.env && (ctx.env as Record<string, unknown>)[key]) {
      return String((ctx.env as Record<string, unknown>)[key]);
    }
  } catch {}

  // 3. Known project fallback for DISCORD_CLIENT_ID
  if (key === "DISCORD_CLIENT_ID" || key === "NEXT_PUBLIC_DISCORD_CLIENT_ID") {
    return "1452768777585299486";
  }

  return fallback;
}


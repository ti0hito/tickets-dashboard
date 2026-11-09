import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const clientId = getEnv("DISCORD_CLIENT_ID", "1452768777585299486");
  
  // Try to use the env variable first, then fallback to dynamic
  let redirectUri = getEnv("NEXT_PUBLIC_DISCORD_REDIRECT_URI") || getEnv("DISCORD_REDIRECT_URI");
  if (redirectUri && redirectUri.includes(" #")) {
    redirectUri = redirectUri.split(" #")[0].trim(); // Clean up comments if any
  }

  if (!redirectUri) {
    const host = request.headers.get("host");
    const protocol = host?.includes("localhost") || host?.includes("127.0.0.1") ? "http" : "https";
    const origin = `${protocol}://${host}`;
    redirectUri = `${origin}/api/auth/callback`;
  }
  
  if (!clientId) {
    return NextResponse.json({ error: "Missing DISCORD_CLIENT_ID in .env" }, { status: 500 });
  }

  const scope = ["identify", "guilds"].join(" ");
  const url = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}`;

  return NextResponse.redirect(url);
}

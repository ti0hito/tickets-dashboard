import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const clientId = process.env.DISCORD_CLIENT_ID;
  
  // Try to use the env variable first, then fallback to dynamic
  let redirectUri = process.env.NEXT_PUBLIC_DISCORD_REDIRECT_URI || process.env.DISCORD_REDIRECT_URI;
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

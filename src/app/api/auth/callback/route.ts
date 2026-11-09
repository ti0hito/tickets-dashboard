import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { encrypt } from "@/lib/auth";
import { cookies } from "next/headers";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  // Detect origin dynamically
  const host = request.headers.get("host");
  const protocol = host?.includes("localhost") || host?.includes("127.0.0.1") ? "http" : "https";
  const origin = `${protocol}://${host}`;
  
  let redirectUri = getEnv("NEXT_PUBLIC_DISCORD_REDIRECT_URI") || getEnv("DISCORD_REDIRECT_URI");
  if (redirectUri && redirectUri.includes(" #")) {
    redirectUri = redirectUri.split(" #")[0].trim(); // Clean up comments if any
  }
  if (!redirectUri) {
    redirectUri = `${origin}/api/auth/callback`;
  }

  if (!code) {
    return NextResponse.redirect(new URL("/", origin));
  }

  const clientId = getEnv("DISCORD_CLIENT_ID", "1452768777585299486");
  const clientSecret = getEnv("DISCORD_CLIENT_SECRET");

  try {
    const params = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    });

    const tokenResponse = await axios.post(
      "https://discord.com/api/oauth2/token",
      params.toString(),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const { access_token } = tokenResponse.data;

    const userResponse = await axios.get("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    const user = userResponse.data;

    // Create session
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const session = await encrypt({ user, accessToken: access_token, expires });

    // Save session in cookie
    (await cookies()).set("session", session, { 
      expires, 
      httpOnly: true, 
      secure: protocol === "https", // Only secure in production
      sameSite: "lax",
      path: "/"
    });

    return NextResponse.redirect(new URL("/", origin));
  } catch (error: any) {
    console.error("Auth error:", error.response?.data || error.message);
    return NextResponse.redirect(new URL("/?error=auth_failed", origin));
  }
}

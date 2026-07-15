import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { encrypt } from "@/lib/auth";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  // Detect origin dynamically
  const host = request.headers.get("host");
  const protocol = host?.includes("localhost") || host?.includes("127.0.0.1") ? "http" : "https";
  const origin = `${protocol}://${host}`;
  
  let redirectUri = process.env.NEXT_PUBLIC_DISCORD_REDIRECT_URI || process.env.DISCORD_REDIRECT_URI;
  if (redirectUri && redirectUri.includes(" #")) {
    redirectUri = redirectUri.split(" #")[0].trim(); // Clean up comments if any
  }
  if (!redirectUri) {
    redirectUri = `${origin}/api/auth/callback`;
  }

  if (!code) {
    return NextResponse.redirect(new URL("/", origin));
  }

  try {
    const params = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID!,
      client_secret: process.env.DISCORD_CLIENT_SECRET!,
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

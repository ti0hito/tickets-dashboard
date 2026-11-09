import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";

function getKey() {
  const secret = getEnv("JWT_SECRET", "secret");
  return new TextEncoder().encode(secret);
}

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getKey());
}

export async function decrypt(input: string): Promise<any> {
  const { payload } = await jwtVerify(input, getKey(), {
    algorithms: ["HS256"],
  });
  return payload;
}

export async function getSession() {
  const session = (await cookies()).get("session")?.value;
  if (!session) return null;
  return await decrypt(session);
}

export async function updateSession(request: NextRequest) {
  const session = request.cookies.get("session")?.value;
  if (!session) return;

  // Refresh the session so it doesn't expire
  const parsed = await decrypt(session);
  parsed.expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const res = NextResponse.next();
  res.cookies.set({
    name: "session",
    value: await encrypt(parsed),
    httpOnly: true,
    expires: parsed.expires,
  });
  return res;
}

// Cache object for user guilds to prevent Discord API rate limits
const userGuildsCache = new Map<string, { expiresAt: number, promise: Promise<any[]> }>();

export async function getUserGuilds(accessToken: string, forceRefresh = false, retryCount = 0): Promise<any[]> {
  if (!accessToken) return [];

  const now = Date.now();
  const cached = userGuildsCache.get(accessToken);

  if (!forceRefresh && cached && cached.expiresAt > now) {
    return cached.promise;
  }

  const promise = (async () => {
    try {
      const response = await fetch("https://discord.com/api/v10/users/@me/guilds", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      
      if (response.status === 429 && retryCount < 3) {
        const data = await response.json();
        const retryAfter = data.retry_after || 1;
        await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
        return getUserGuilds(accessToken, forceRefresh, retryCount + 1);
      }

      if (!response.ok) {
        userGuildsCache.delete(accessToken);
        return [];
      }
      
      return await response.json();
    } catch (error) {
      console.error("Failed to fetch user guilds:", error);
      userGuildsCache.delete(accessToken);
      return [];
    }
  })();

  // Cache the promise for 5 minutes
  userGuildsCache.set(accessToken, { expiresAt: now + 5 * 60 * 1000, promise });
  
  return promise;
}

export async function checkGuildAccess(accessToken: string, guildId: string): Promise<boolean> {
  if (!accessToken || !guildId) return false;

  const guilds = await getUserGuilds(accessToken);
  const guild = guilds.find((g: any) => g.id === guildId);
  
  if (!guild) return false;

  const isOwner = guild.owner;
  const isAdmin = (BigInt(guild.permissions) & BigInt(0x8)) === BigInt(0x8);
  const canManage = (BigInt(guild.permissions) & BigInt(0x20)) === BigInt(0x20);

  return isOwner || isAdmin || canManage;
}

import { NextRequest, NextResponse } from "next/server";
import { getSession, getUserGuilds } from "@/lib/auth";
import axios from "axios";

const DISCORD_API = "https://discord.com/api/v10";

// Cache bot guilds to prevent Rate Limits on the bot token
let botGuildsPromiseCache: { promise: Promise<string[]>, expiresAt: number } | null = null;

function getBotGuilds(retryCount = 0, forceRefresh = false): Promise<string[]> {
  const now = Date.now();
  if (!forceRefresh && botGuildsPromiseCache && botGuildsPromiseCache.expiresAt > now) {
    return botGuildsPromiseCache.promise;
  }

  const fetchPromise = axios.get(`${DISCORD_API}/users/@me/guilds?limit=200`, {
    headers: { Authorization: `Bot ${process.env.TOKEN}` },
  }).then(res => res.data.map((g: any) => g.id)).catch(async error => {
    if (error.response && error.response.status === 429 && retryCount < 3) {
      const retryAfter = error.response.data.retry_after || 1;
      console.log(`[Bot] Rate limited. Retrying after ${retryAfter}s...`);
      await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
      return getBotGuilds(retryCount + 1, forceRefresh);
    }
    botGuildsPromiseCache = null;
    throw error;
  });

  botGuildsPromiseCache = {
    promise: fetchPromise,
    expiresAt: now + 5 * 60 * 1000, // 5 minutes cache
  };

  return fetchPromise;
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  
  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "true";

  try {
    // Fetch user guilds using cached function
    const userGuilds = await getUserGuilds(session.accessToken, forceRefresh);

    // Fetch bot guilds using cached function
    const botGuilds = await getBotGuilds(0, forceRefresh);

    // Filter guilds where user has permissions and attach hasBot flag
    const manageableGuilds = userGuilds.filter((guild: any) => {
      const isOwner = guild.owner;
      const isAdmin = (BigInt(guild.permissions) & BigInt(0x8)) === BigInt(0x8);
      const canManage = (BigInt(guild.permissions) & BigInt(0x20)) === BigInt(0x20);
      return isOwner || isAdmin || canManage;
    }).map((guild: any) => ({
      ...guild,
      hasBot: botGuilds.includes(guild.id)
    }));

    return NextResponse.json(manageableGuilds);
  } catch (error: any) {
    console.error("Error fetching guilds:", error.response?.data || error.message);
    return NextResponse.json({ error: "Failed to fetch guilds" }, { status: 500 });
  }
}

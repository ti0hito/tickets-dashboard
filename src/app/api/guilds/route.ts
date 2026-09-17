import { NextRequest, NextResponse } from "next/server";
import { getSession, getUserGuilds } from "@/lib/auth";
import axios from "axios";

const DISCORD_API = "https://discord.com/api/v10";
const PROD_TOKEN = "MTQ1Mjc2ODc3NzU4NTI5OTQ4Ng.GNs29R.BrJjLDlJ_1Rs2pEUGHCu0bOYPjPJh5Utso9NBY";

// Cache bot guilds to prevent Rate Limits on the bot token
let botGuildsPromiseCache: { promise: Promise<string[]>, expiresAt: number } | null = null;

async function fetchAllBotGuilds(): Promise<string[]> {
  const token = (process.env.TOKEN || PROD_TOKEN).trim();
  const allGuildIds: string[] = [];
  let afterId: string | null = null;
  let retryCount = 0;

  while (true) {
    const url: string = afterId
      ? `${DISCORD_API}/users/@me/guilds?limit=200&after=${afterId}`
      : `${DISCORD_API}/users/@me/guilds?limit=200`;

    let res;
    try {
      res = await axios.get(url, {
        headers: { Authorization: `Bot ${token}` },
      });
      retryCount = 0; // Reset retry counter on success
    } catch (error: any) {
      if (error.response && error.response.status === 429 && retryCount < 3) {
        retryCount++;
        const retryAfter = error.response.data?.retry_after || 1;
        console.log(`[Bot] Rate limited. Retrying page in ${retryAfter}s...`);
        await new Promise(resolve => setTimeout(resolve, (retryAfter + 0.5) * 1000));
        continue; // Retry ONLY current page, do NOT restart from page 1!
      }
      console.error("Error in fetchAllBotGuilds:", error.response?.data || error.message);
      break; // Exit loop on unrecoverable error and return whatever we got so far
    }

    const guilds = res.data || [];
    if (!Array.isArray(guilds) || guilds.length === 0) break;

    for (const g of guilds) {
      allGuildIds.push(g.id);
    }

    const lastId = guilds[guilds.length - 1]?.id;
    if (!lastId || lastId === afterId) break;
    afterId = lastId;
  }

  return allGuildIds;
}

function getBotGuilds(retryCount = 0, forceRefresh = false): Promise<string[]> {
  const now = Date.now();
  if (!forceRefresh && botGuildsPromiseCache && botGuildsPromiseCache.expiresAt > now) {
    return botGuildsPromiseCache.promise;
  }

  const fetchPromise = fetchAllBotGuilds().catch(err => {
    botGuildsPromiseCache = null;
    throw err;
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

    // Fetch bot guilds with pagination using cached function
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

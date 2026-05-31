import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import axios from "axios";

const DISCORD_API = "https://discord.com/api/v10";

export async function GET() {
  const session = await getSession();
  
  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Fetch user guilds
    const userGuildsRes = await axios.get(`${DISCORD_API}/users/@me/guilds`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
    });
    const userGuilds = userGuildsRes.data;

    // Fetch bot guilds
    const botGuildsRes = await axios.get(`${DISCORD_API}/users/@me/guilds`, {
      headers: { Authorization: `Bot ${process.env.TOKEN}` },
    });
    const botGuilds = botGuildsRes.data.map((g: any) => g.id);

    // Filter guilds where user has permissions and bot is present
    const manageableGuilds = userGuilds.filter((guild: any) => {
      const isOwner = guild.owner;
      const isAdmin = (BigInt(guild.permissions) & BigInt(0x8)) === BigInt(0x8);
      const canManage = (BigInt(guild.permissions) & BigInt(0x20)) === BigInt(0x20);
      const botPresent = botGuilds.includes(guild.id);
      
      return (isOwner || isAdmin || canManage) && botPresent;
    });

    return NextResponse.json(manageableGuilds);
  } catch (error: any) {
    console.error("Error fetching guilds:", error.response?.data || error.message);
    return NextResponse.json({ error: "Failed to fetch guilds" }, { status: 500 });
  }
}

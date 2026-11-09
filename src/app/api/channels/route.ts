import { NextResponse } from "next/server";
import { getSession, checkGuildAccess } from "@/lib/auth";
import { getEnv } from "@/lib/env";

export async function GET(request: Request) {
  const TOKEN = getEnv("TOKEN");
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const guildId = searchParams.get("guildId");

  if (!guildId || !TOKEN) {
    return NextResponse.json({ error: "Missing guildId or token" }, { status: 400 });
  }

  const hasAccess = await checkGuildAccess(session.accessToken, guildId);
  if (!hasAccess) return NextResponse.json({ error: "Forbidden: No access to this guild" }, { status: 403 });

  try {
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
      headers: {
        Authorization: `Bot ${TOKEN}`,
      },
    });

    if (!res.ok) {
      throw new Error("Failed to fetch channels from Discord");
    }

    const channels = await res.json();
    
    // Sort channels by raw position from Discord
    const filtered = channels
      .filter((c: any) => c.type === 0 || c.type === 5 || c.type === 4) // Text, Announcement ou Categoria
      .sort((a: any, b: any) => a.position - b.position)
      .map((c: any) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        position: c.position
      }));

    return NextResponse.json(filtered);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch channels" }, { status: 500 });
  }
}

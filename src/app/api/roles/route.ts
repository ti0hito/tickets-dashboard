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
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
      headers: {
        Authorization: `Bot ${TOKEN}`,
      },
    });

    if (!res.ok) {
      throw new Error("Failed to fetch roles from Discord");
    }

    const roles = await res.json();
    
    // Sort roles by position (descending, so higher roles appear first like in Discord)
    const filtered = roles
      .filter((r: any) => r.name !== "@everyone")
      .sort((a: any, b: any) => b.position - a.position)
      .map((r: any) => ({
        id: r.id,
        name: r.name,
        color: r.color,
        position: r.position
      }));

    return NextResponse.json(filtered);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch roles" }, { status: 500 });
  }
}

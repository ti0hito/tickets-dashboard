import { NextResponse } from "next/server";

const TOKEN = process.env.TOKEN;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const guildId = searchParams.get("guildId");

  if (!guildId || !TOKEN) {
    return NextResponse.json({ error: "Missing guildId or token" }, { status: 400 });
  }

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

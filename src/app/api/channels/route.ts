import { NextResponse } from "next/server";

const TOKEN = process.env.TOKEN;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const guildId = searchParams.get("guildId");

  if (!guildId || !TOKEN) {
    return NextResponse.json({ error: "Missing guildId or token" }, { status: 400 });
  }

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
      .filter((c: any) => c.type === 0 || c.type === 5) // Text or Announcement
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

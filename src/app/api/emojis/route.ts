import { NextResponse } from "next/server";

const TOKEN = process.env.TOKEN;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const guildId = searchParams.get("guildId");

  if (!guildId || !TOKEN) {
    return NextResponse.json({ error: "Missing guildId or token" }, { status: 400 });
  }

  try {
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/emojis`, {
      headers: {
        Authorization: `Bot ${TOKEN}`,
      },
    });

    if (!res.ok) {
      throw new Error("Failed to fetch emojis from Discord");
    }

    const emojis = await res.json();
    
    const emojiList = emojis.map((e: any) => ({
      id: e.id,
      name: e.name,
      animated: e.animated,
      identifier: e.animated ? `<a:${e.name}:${e.id}>` : `<:${e.name}:${e.id}>`,
      url: `https://cdn.discordapp.com/emojis/${e.id}.${e.animated ? "gif" : "png"}`
    }));

    return NextResponse.json(emojiList);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch emojis" }, { status: 500 });
  }
}

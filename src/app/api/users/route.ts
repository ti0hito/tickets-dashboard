import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getEnv } from "@/lib/env";

export async function GET(request: Request) {
  const TOKEN = getEnv("TOKEN");
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");

  if (!userId || !TOKEN) {
    return NextResponse.json({ error: "Missing userId or token" }, { status: 400 });
  }

  try {
    const res = await fetch(`https://discord.com/api/v10/users/${userId}`, {
      headers: {
        Authorization: `Bot ${TOKEN}`,
      },
    });

    if (!res.ok) {
      throw new Error("Failed to fetch user from Discord");
    }

    const user = await res.json();

    return NextResponse.json({
      id: user.id,
      name: user.username,
      avatar: user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : null
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 });
  }
}

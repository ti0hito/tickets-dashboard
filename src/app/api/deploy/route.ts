import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { TicketConfig } from "@/models/TicketConfig";
import { getSession, checkGuildAccess } from "@/lib/auth";

const TOKEN = process.env.TOKEN;

export async function POST(request: Request) {
  await dbConnect();
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { guildId, panelId = "main" } = await request.json();

  if (!guildId || !TOKEN) {
    return NextResponse.json({ error: "Missing guildId or token" }, { status: 400 });
  }

  const hasAccess = await checkGuildAccess(session.accessToken, guildId);
  if (!hasAccess) return NextResponse.json({ error: "Forbidden: No access to this guild" }, { status: 403 });

  try {
    const config = await TicketConfig.findOne({ guildId, panelId });
    if (!config) {
      return NextResponse.json({ error: "Config not found for this panel" }, { status: 404 });
    }

    const embed: any = {
      title: config.embedTitle,
      description: config.embedDescription,
      color: parseInt(config.embedColor.replace("#", ""), 16),
    };

    if (config.embedAuthorName) {
      embed.author = {
        name: config.embedAuthorName,
        icon_url: config.embedAuthorIcon,
      };
    }

    if (config.embedThumbnail) {
      embed.thumbnail = { url: config.embedThumbnail };
    }

    if (config.embedImage) {
      embed.image = { url: config.embedImage };
    }

    if (config.embedFooterText) {
      embed.footer = {
        text: config.embedFooterText,
        icon_url: config.embedFooterIcon,
      };
    }

    if (config.embedTimestamp) {
      embed.timestamp = new Date().toISOString();
    }

    const components: any[] = [];

    if (config.componentType === "select") {
      components.push({
        type: 1,
        components: [{
          type: 3,
          custom_id: `ticket-select-${panelId}`,
          placeholder: "Selecione uma categoria...",
          options: config.categories.map((cat: any) => ({
            label: cat.name,
            description: cat.description,
            value: cat.id,
            emoji: parseEmoji(cat.emoji),
          })),
        }],
      });
    } else {
      const buttons = config.categories.map((cat: any) => ({
        type: 2,
        style: 2,
        label: cat.name,
        custom_id: `ticket-btn-${panelId}-${cat.id}`,
        emoji: parseEmoji(cat.emoji),
      }));

      for (let i = 0; i < buttons.length; i += 5) {
        components.push({
          type: 1,
          components: buttons.slice(i, i + 5),
        });
      }
    }

    const res = await fetch(`https://discord.com/api/v10/channels/${config.channelId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        embeds: [embed],
        components,
      }),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || "Failed to send message to Discord");
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || "Failed to deploy panel" }, { status: 500 });
  }
}

function parseEmoji(emojiStr: string) {
  if (!emojiStr) return undefined;
  if (emojiStr.startsWith("<")) {
    const match = emojiStr.match(/<a?:(\w+):(\d+)>/);
    if (match) {
      return {
        name: match[1],
        id: match[2],
        animated: emojiStr.startsWith("<a:"),
      };
    }
  }
  return { name: emojiStr };
}

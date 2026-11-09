import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { TicketConfig } from "@/models/TicketConfig";
import { getSession, checkGuildAccess } from "@/lib/auth";
import { normalizeMessage, toDiscordPayload, validateMessage } from "discord-builder/core";
import { validateTicketV2 } from "@/lib/ticketV2";
import { getEnv } from "@/lib/env";

let TOKEN = getEnv("TOKEN");

function trunc(s: any, max: number) {
  const str = String(s || "");
  return str.length > max ? str.slice(0, max) : str;
}

function safeCustomId(parts: string[], max: number = 100) {
  let result = parts.join("-");
  while (result.length > max && parts.length > 1) {
    parts[parts.length - 1] = trunc(parts[parts.length - 1], Math.max(0, max - (result.length - parts[parts.length - 1].length)));
    result = parts.join("-");
  }
  return trunc(result, max);
}

function formatDiscordError(error: any): string {
  if (error?.code === 50001) {
    return "O bot não tem acesso a este canal (Missing Access - 50001). Verifique se o bot está no servidor e se possui permissão de 'Ver Canal' no canal configurado.";
  }
  if (error?.code === 50013) {
    return "O bot não tem permissões suficientes para enviar a mensagem (Missing Permissions - 50013). Conceda 'Ver Canal' e 'Enviar Mensagens' para o bot.";
  }
  if (error?.code === 10003) {
    return "O canal configurado não foi encontrado no servidor (Unknown Channel - 10003). Selecione novamente o canal na aba Configurações.";
  }
  return (error?.message || "Falha ao enviar mensagem para o Discord") + (error?.errors ? ` | Detalhes: ${JSON.stringify(error.errors).slice(0, 800)}` : "");
}

export async function POST(request: Request) {
  await dbConnect();
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { guildId, panelId = "main", messageMode: requestedMode } = await request.json();
  TOKEN = TOKEN || getEnv("TOKEN");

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

    // Formato Components V2: publica a mensagem montada no builder (sem embed).
    const activeMode = requestedMode || config.messageMode || "embed";
    if (requestedMode && config.messageMode !== requestedMode) {
      config.messageMode = requestedMode;
      await TicketConfig.updateOne({ guildId, panelId }, { $set: { messageMode: requestedMode } });
    }
    if (activeMode === "v2") {
      const message = normalizeMessage(config.messageV2);
      const issues = validateMessage(message);
      if (issues.length) {
        return NextResponse.json(
          { error: `Mensagem V2 inválida (${issues.map((i) => i.code).join(", ")}). Abra a aba Mensagem V2 e corrija os avisos.` },
          { status: 400 }
        );
      }
      const problems = validateTicketV2(message, config);
      if (problems.length) return NextResponse.json({ error: problems.join(" | ") }, { status: 400 });

      const v2Res = await fetch(`https://discord.com/api/v10/channels/${config.channelId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bot ${TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(toDiscordPayload(message)),
      });
      if (!v2Res.ok) {
        const error = await v2Res.json().catch(() => ({}));
        console.error("[DEPLOY V2 ERROR]", JSON.stringify(error).slice(0, 2000));
        throw new Error(formatDiscordError(error));
      }
      return NextResponse.json({ success: true });
    }

    function parseColor(hex: string): number {
      try {
        const clean = String(hex || "").replace("#", "").trim();
        if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return 0x2b2d31;
        return parseInt(clean, 16);
      } catch {
        return 0x2b2d31;
      }
    }

    function validUrl(s: any): string | undefined {
      const str = String(s || "").trim();
      if (!str) return undefined;
      if (!/^https?:\/\//i.test(str)) return undefined;
      return trunc(str, 2048);
    }

    const embed: any = {
      title: trunc(config.embedTitle, 256),
      description: trunc(config.embedDescription, 4096),
      color: parseColor(config.embedColor),
    };

    if (!embed.title && !embed.description && !embed.image && !embed.thumbnail) {
      embed.description = "Selecione uma opção abaixo para abrir um ticket.";
    }

    if (config.embedAuthorName) {
      embed.author = {
        name: trunc(config.embedAuthorName, 256),
      };
      const icon = validUrl(config.embedAuthorIcon);
      if (icon) (embed.author as any).icon_url = icon;
    }

    const thumbUrl = validUrl(config.embedThumbnail);
    if (thumbUrl) embed.thumbnail = { url: thumbUrl };

    const imgUrl = validUrl(config.embedImage);
    if (imgUrl) embed.image = { url: imgUrl };

    if (config.embedFooterText) {
      embed.footer = {
        text: trunc(config.embedFooterText, 2048),
      };
      const fIcon = validUrl(config.embedFooterIcon);
      if (fIcon) (embed.footer as any).icon_url = fIcon;
    }

    if (config.embedTimestamp) {
      embed.timestamp = new Date().toISOString();
    }

    // Ensure embed total characters <= 6000 (Discord API limit)
    // Sum: title + description + author.name + footer.text
    let embedTotal =
      (embed.title || "").length +
      (embed.description || "").length +
      (embed.author?.name || "").length +
      (embed.footer?.text || "").length;

    const EMBED_TOTAL_MAX = 6000;
    if (embedTotal > EMBED_TOTAL_MAX) {
      // Priority: trim description first (longest by far), then others
      let overflow = embedTotal - EMBED_TOTAL_MAX;
      if (embed.description) {
        const descTrim = Math.min(overflow, (embed.description as string).length);
        embed.description = trunc(embed.description, (embed.description as string).length - descTrim);
        overflow -= descTrim;
      }
      if (overflow > 0 && embed.title) {
        const titleTrim = Math.min(overflow, (embed.title as string).length);
        embed.title = trunc(embed.title, (embed.title as string).length - titleTrim);
        overflow -= titleTrim;
      }
      if (overflow > 0 && embed.footer?.text) {
        const footerTrim = Math.min(overflow, (embed.footer.text as string).length);
        embed.footer.text = trunc(embed.footer.text, (embed.footer.text as string).length - footerTrim);
      }
    }

    const components: any[] = [];

    if (config.componentType === "select") {
      let selectOptions = config.categories
        .filter((cat: any) => {
          // Filter out categories without a valid label (Discord requires label)
          const label = trunc(cat.name, 25);
          return label.trim().length > 0;
        })
        .map((cat: any) => {
          const label = trunc(cat.name, 25).trim();
          const opt: any = {
            label,
            value: trunc(cat.id, 50) || trunc(cat.name || Math.random().toString(36), 50),
          };
          const desc = cat.description ? trunc(cat.description, 50).trim() : "";
          if (desc) opt.description = desc;
          const emoji = parseEmoji(cat.emoji);
          if (emoji) opt.emoji = emoji;
          return opt;
        })
        .slice(0, 25); // Discord max 25 options per select

      // If no valid categories, add a placeholder option to avoid empty select error
      if (selectOptions.length === 0) {
        selectOptions = [{ label: "Sem categorias", value: "empty" }];
      }

      components.push({
        type: 1,
        components: [{
          type: 3,
          custom_id: safeCustomId(["ticket-select", trunc(panelId, 50)]),
          placeholder: trunc("Selecione uma categoria...", 100),
          min_values: 1,
          max_values: 1,
          options: selectOptions,
        }],
      });
    } else {
      const buttons = config.categories
        .filter((cat: any) => {
          // Button needs at least label OR emoji
          const label = trunc(cat.name, 80);
          const hasLabel = label.trim().length > 0;
          const hasEmoji = !!parseEmoji(cat.emoji);
          return hasLabel || hasEmoji;
        })
        .map((cat: any) => {
          const btn: any = {
            type: 2,
            style: 2,
            custom_id: safeCustomId(["ticket-btn", trunc(panelId, 50), trunc(cat.id, 50)]),
          };
          const label = trunc(cat.name, 80).trim();
          if (label) btn.label = label;
          const emoji = parseEmoji(cat.emoji);
          if (emoji) btn.emoji = emoji;
          return btn;
        });

      // Discord max 5 buttons per Action Row (already respected)
      // Also limit total Action Rows to 5 (but buttons/categories rarely exceed 25 = 5 rows of 5)
      for (let i = 0; i < buttons.length; i += 5) {
        components.push({
          type: 1,
          components: buttons.slice(i, i + 5),
        });
        if (components.length >= 5) break; // Discord max 5 Action Rows per message
      }
    }

    const payload = { embeds: [embed], components };
    let payloadStr: string;
    try {
      payloadStr = JSON.stringify(payload);
    } catch (e: any) {
      console.error("[DEPLOY ERROR] Failed to stringify payload:", e);
      throw new Error("Internal error: Failed to build Discord payload");
    }

    // Debug: log payload structure
    console.log("[DEPLOY] Sending payload to Discord -", {
      embedTitle: trunc(embed.title, 50),
      components: components.length,
      categories: config.categories.length,
      payloadBytes: payloadStr.length,
    });

    const res = await fetch(`https://discord.com/api/v10/channels/${config.channelId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${TOKEN}`,
        "Content-Type": "application/json",
      },
      body: payloadStr,
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      const details = JSON.stringify(error, null, 2).slice(0, 3000);
      console.error("[DEPLOY ERROR] Discord API Invalid Form Body:\n", details);
      console.error("[DEPLOY ERROR] Payload summary (first 1500 chars):", payloadStr.slice(0, 1500));
      console.error("[DEPLOY ERROR] Channel ID:", config.channelId, "Guild ID:", guildId, "Panel ID:", panelId);
      throw new Error(formatDiscordError(error));
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || "Failed to deploy panel" }, { status: 500 });
  }
}

function parseEmoji(emojiStr: string): { name: string; id?: string; animated?: boolean } | undefined {
  const s = String(emojiStr || "").trim();
  if (!s) return undefined;

  if (s.startsWith("<")) {
    const match = s.match(/<(a?):(\w+):(\d+)>/);
    if (match) {
      const [, animatedFlag, name, id] = match;
      return {
        name: trunc(name, 32),
        id,
        ...(animatedFlag === "a" ? { animated: true } : {}),
      };
    }
    // Fallback para formato de emoji custom que não deu match
    return undefined;
  }

  // Emoji unicode padrão - limite de segurança
  return { name: trunc(s, 16) };
}

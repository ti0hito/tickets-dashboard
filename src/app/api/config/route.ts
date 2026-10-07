import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { TicketConfig } from "@/models/TicketConfig";
import { getSession, checkGuildAccess } from "@/lib/auth";
import { normalizeMessage } from "discord-builder/core";

export async function GET(request: Request) {
  await dbConnect();
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const guildId = searchParams.get("guildId");
  const panelId = searchParams.get("panelId");

  if (guildId) {
    const hasAccess = await checkGuildAccess(session.accessToken, guildId);
    if (!hasAccess) return NextResponse.json({ error: "Forbidden: No access to this guild" }, { status: 403 });
  }

  try {
    if (panelId && guildId) {
      const config = await TicketConfig.findOne({ guildId, panelId });
      return NextResponse.json(config);
    } else if (guildId) {
      const configs = await TicketConfig.find({ guildId });
      return NextResponse.json(configs);
    }
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch config" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  await dbConnect();
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { _id, __v, ...updateData } = body;
    
    if (!updateData.guildId) {
      return NextResponse.json({ error: "guildId is required" }, { status: 400 });
    }

    const hasAccess = await checkGuildAccess(session.accessToken, updateData.guildId);
    if (!hasAccess) return NextResponse.json({ error: "Forbidden: No access to this guild" }, { status: 403 });

    function trunc(s: any, max: number) {
      const str = String(s || "");
      return str.length > max ? str.slice(0, max) : str;
    }

    // Ensure panelId and panelName have defaults if missing + truncate to safe limits
    updateData.panelId = trunc(updateData.panelId || "main", 50);
    updateData.panelName = trunc(updateData.panelName || "Principal", 100);

    // Truncate embed fields to Discord API limits
    if (updateData.embedTitle !== undefined) updateData.embedTitle = trunc(updateData.embedTitle, 256);
    if (updateData.embedDescription !== undefined) updateData.embedDescription = trunc(updateData.embedDescription, 4096);
    if (updateData.embedColor !== undefined) updateData.embedColor = trunc(updateData.embedColor, 20);
    if (updateData.embedAuthorName !== undefined) updateData.embedAuthorName = trunc(updateData.embedAuthorName, 256);
    if (updateData.embedAuthorIcon !== undefined) updateData.embedAuthorIcon = trunc(updateData.embedAuthorIcon, 2048);
    if (updateData.embedThumbnail !== undefined) updateData.embedThumbnail = trunc(updateData.embedThumbnail, 2048);
    if (updateData.embedImage !== undefined) updateData.embedImage = trunc(updateData.embedImage, 2048);
    if (updateData.embedFooterText !== undefined) updateData.embedFooterText = trunc(updateData.embedFooterText, 2048);
    if (updateData.embedFooterIcon !== undefined) updateData.embedFooterIcon = trunc(updateData.embedFooterIcon, 2048);

    // Formato de publicação e mensagem V2 (o builder só guarda campos que o Discord aceita)
    if (updateData.messageMode !== undefined) updateData.messageMode = updateData.messageMode === "v2" ? "v2" : "embed";
    if (updateData.messageV2 !== undefined) updateData.messageV2 = normalizeMessage(updateData.messageV2);

    // Modo de criação, nomeação e aparência do ticket
    const cleanMode = (m: any, allowInherit = false) =>
      m === "channel" || m === "thread" ? m : (allowInherit ? "" : "thread");
    const cleanId = (v: any) => String(v || "").replace(/\D/g, "").slice(0, 20);
    if (updateData.ticketMode !== undefined) updateData.ticketMode = cleanMode(updateData.ticketMode);
    if (updateData.ticketParentId !== undefined) updateData.ticketParentId = cleanId(updateData.ticketParentId);
    if (updateData.ticketNameTemplate !== undefined) updateData.ticketNameTemplate = trunc(updateData.ticketNameTemplate, 100);
    if (updateData.ticketClaimNameTemplate !== undefined) updateData.ticketClaimNameTemplate = trunc(updateData.ticketClaimNameTemplate, 100);
    if (updateData.ticketWelcome !== undefined) {
      const w = updateData.ticketWelcome || {};
      updateData.ticketWelcome = {
        title: trunc(w.title, 200),
        message: trunc(w.message, 2000),
        color: trunc(w.color, 20),
        image: trunc(w.image, 2048),
        mentionSupport: w.mentionSupport !== false,
        showClaim: w.showClaim !== false,
        showAddMember: w.showAddMember !== false,
        showCall: w.showCall !== false,
      };
    }

    // Clean up categories to ensure they match the schema
    if (updateData.categories) {
      const compType = updateData.componentType;
      const CAT_NAME_MAX = compType === "select" ? 25 : 80;

      updateData.categories = updateData.categories.map((cat: any) => ({
        id: String(cat.id || Math.random().toString(36).substr(2, 9)),
        name: trunc(cat.name, CAT_NAME_MAX),
        description: trunc(cat.description, 50),
        emoji: trunc(cat.emoji, 100),
        roleId: String(cat.roleId || ""),
        ticketMode: cleanMode(cat.ticketMode, true),
        ticketParentId: cleanId(cat.ticketParentId),
        questions: (cat.questions || []).map((q: any) => ({
          label: trunc(q.label, 45),
          placeholder: trunc(q.placeholder, 100),
          style: String(q.style || "short"),
          required: Boolean(q.required),
          minValues: Number(q.minValues) || 0,
          maxValues: Number(q.maxValues) || 0,
          options: (q.options || []).map((opt: any) => ({
            label: trunc(opt.label, 80),
            value: trunc(opt.value, 50)
          }))
        }))
      }));
    }

    // Clean up customActions if present
    if (updateData.customActions) {
      updateData.customActions = updateData.customActions.map((action: any) => ({
        customId: trunc(action.customId, 100),
        action: String(action.action || "ticket"),
        panelId: action.panelId ? trunc(action.panelId, 50) : undefined,
        categoryId: action.categoryId ? trunc(action.categoryId, 50) : undefined,
        roleId: action.roleId ? String(action.roleId) : undefined
      }));
    }

    // Usar updateOne para garantir substituição total e evitar problemas de merge do findOneAndUpdate
    await TicketConfig.updateOne(
      { guildId: updateData.guildId, panelId: updateData.panelId },
      { $set: updateData },
      { upsert: true }
    );

    const config = await TicketConfig.findOne({ 
      guildId: updateData.guildId, 
      panelId: updateData.panelId 
    });
    
    console.log(`Config saved for guild ${updateData.guildId}, panel ${updateData.panelId}. Categories: ${config?.categories?.length}`);
    
    return NextResponse.json(config);
  } catch (error: any) {
    console.error("Error updating config:", error);
    return NextResponse.json({ 
      error: "Failed to update config", 
      details: error.message 
    }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  await dbConnect();
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const guildId = searchParams.get("guildId");
  const panelId = searchParams.get("panelId");

  if (!guildId || !panelId) {
    return NextResponse.json({ error: "guildId and panelId are required" }, { status: 400 });
  }

  const hasAccess = await checkGuildAccess(session.accessToken, guildId);
  if (!hasAccess) return NextResponse.json({ error: "Forbidden: No access to this guild" }, { status: 403 });

  try {
    await TicketConfig.findOneAndDelete({ guildId, panelId });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete config" }, { status: 500 });
  }
}

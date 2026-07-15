import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { TicketConfig } from "@/models/TicketConfig";
import { getSession, checkGuildAccess } from "@/lib/auth";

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

    // Ensure panelId and panelName have defaults if missing
    updateData.panelId = updateData.panelId || "main";
    updateData.panelName = updateData.panelName || "Principal";

    // Clean up categories to ensure they match the schema
    if (updateData.categories) {
      updateData.categories = updateData.categories.map((cat: any) => ({
        id: String(cat.id || Math.random().toString(36).substr(2, 9)),
        name: String(cat.name || ""),
        description: String(cat.description || ""),
        emoji: String(cat.emoji || "🎫"),
        roleId: String(cat.roleId || ""),
        questions: (cat.questions || []).map((q: any) => ({
          label: String(q.label || ""),
          placeholder: String(q.placeholder || ""),
          style: String(q.style || "short"),
          required: Boolean(q.required),
          minValues: Number(q.minValues) || 0,
          maxValues: Number(q.maxValues) || 0,
          options: (q.options || []).map((opt: any) => ({
            label: String(opt.label || ""),
            value: String(opt.value || "")
          }))
        }))
      }));
    }

    // Clean up customActions if present
    if (updateData.customActions) {
      updateData.customActions = updateData.customActions.map((action: any) => ({
        customId: String(action.customId || ""),
        action: String(action.action || "ticket"),
        panelId: action.panelId ? String(action.panelId) : undefined,
        categoryId: action.categoryId ? String(action.categoryId) : undefined,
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

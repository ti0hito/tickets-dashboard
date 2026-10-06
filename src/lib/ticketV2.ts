// Ponte entre o painel de tickets e o builder de mensagens Components V2.
// Sem React: roda no navegador (editor) e no servidor (validação e publicação).
import { CT, collectCustomIds, parseEmoji, type Component, type V2Message } from "discord-builder/core";

export interface TicketPanelLike {
  panelId?: string;
  componentType?: "button" | "select";
  categories?: { id: string; name?: string; description?: string; emoji?: string }[];
  customActions?: { customId?: string }[];
  embedTitle?: string;
  embedDescription?: string;
  embedColor?: string;
  embedAuthorName?: string;
  embedThumbnail?: string;
  embedImage?: string;
  embedFooterText?: string;
}

export interface TicketBuilderAction {
  id: string;
  label: string;
  description?: string;
  on?: "button" | "select" | "both";
}

const trunc = (s: unknown, max: number) => String(s ?? "").slice(0, max);
const isUrl = (s: unknown) => /^https?:\/\//i.test(String(s ?? "").trim());

// IDs que o bot (ticketHandlers.ts) entende. Têm que ser idênticos aos usados em /api/deploy.
export const ticketButtonId = (panelId: unknown, categoryId: unknown) =>
  trunc(`ticket-btn-${trunc(panelId || "main", 50)}-${trunc(categoryId, 50)}`, 100);
export const ticketSelectId = (panelId: unknown) => trunc(`ticket-select-${trunc(panelId || "main", 50)}`, 100);

const usableCategories = (panel: TicketPanelLike) =>
  (panel.categories ?? []).filter((c) => c && c.id && (trunc(c.name, 80).trim() || parseEmoji(c.emoji ?? "")));

/** Linhas de ação com as categorias do painel (botões ou menu, conforme o tipo escolhido). */
export function buildCategoryRows(panel: TicketPanelLike): Component[] {
  const cats = usableCategories(panel);
  if (!cats.length) return [];

  if (panel.componentType === "select") {
    const options = cats
      .filter((c) => trunc(c.name, 25).trim())
      .slice(0, 25)
      .map((c) => {
        const opt: Record<string, unknown> = { label: trunc(c.name, 25).trim(), value: trunc(c.id, 50) };
        const desc = trunc(c.description, 50).trim();
        if (desc) opt.description = desc;
        const emoji = parseEmoji(c.emoji ?? "");
        if (emoji) opt.emoji = emoji;
        return opt;
      });
    if (!options.length) return [];
    return [
      {
        type: CT.ActionRow,
        components: [
          { type: CT.StringSelect, custom_id: ticketSelectId(panel.panelId), placeholder: "Selecione uma categoria...", options },
        ],
      },
    ];
  }

  const buttons = cats.map((c) => {
    const btn: Component = { type: CT.Button, style: 2, custom_id: ticketButtonId(panel.panelId, c.id) };
    const label = trunc(c.name, 80).trim();
    if (label) btn.label = label;
    const emoji = parseEmoji(c.emoji ?? "");
    if (emoji) btn.emoji = emoji;
    return btn;
  });
  const rows: Component[] = [];
  for (let i = 0; i < buttons.length && rows.length < 5; i += 5) {
    rows.push({ type: CT.ActionRow, components: buttons.slice(i, i + 5) });
  }
  return rows;
}

const hexToInt = (hex?: string) => {
  const clean = String(hex ?? "").replace("#", "").trim();
  return /^[0-9a-f]{6}$/i.test(clean) ? parseInt(clean, 16) : 0x5865f2;
};

/** Converte o embed atual do painel numa mensagem V2 equivalente (ponto de partida para editar). */
export function embedToV2(panel: TicketPanelLike): V2Message {
  const inner: Component[] = [];
  if (panel.embedAuthorName?.trim()) inner.push({ type: CT.TextDisplay, content: `-# ${trunc(panel.embedAuthorName, 200)}` });

  const text = [panel.embedTitle?.trim() ? `## ${trunc(panel.embedTitle, 256)}` : "", trunc(panel.embedDescription, 3000).trim()]
    .filter(Boolean)
    .join("\n");
  const body = text || "## Central de Suporte\nClique abaixo para abrir um ticket.";
  if (isUrl(panel.embedThumbnail)) {
    inner.push({
      type: CT.Section,
      components: [{ type: CT.TextDisplay, content: body }],
      accessory: { type: CT.Thumbnail, media: { url: String(panel.embedThumbnail).trim() } },
    });
  } else {
    inner.push({ type: CT.TextDisplay, content: body });
  }

  if (isUrl(panel.embedImage)) inner.push({ type: CT.MediaGallery, items: [{ media: { url: String(panel.embedImage).trim() } }] });
  if (panel.embedFooterText?.trim()) inner.push({ type: CT.TextDisplay, content: `-# ${trunc(panel.embedFooterText, 300)}` });

  const rows = buildCategoryRows(panel);
  if (rows.length) inner.push({ type: CT.Separator, divider: true, spacing: 1 }, ...rows);

  return { components: [{ type: CT.Container, accent_color: hexToInt(panel.embedColor), components: inner }] };
}

/** Ações que aparecem no campo "ID" dos botões e menus do builder. */
export function builderActions(panel: TicketPanelLike): TicketBuilderAction[] {
  const actions: TicketBuilderAction[] = usableCategories(panel).map((c) => ({
    id: ticketButtonId(panel.panelId, c.id),
    label: `Abrir ticket: ${trunc(c.name, 40) || c.id}`,
    description: "Botão que abre um ticket nesta categoria",
    on: "button",
  }));
  actions.push({
    id: ticketSelectId(panel.panelId),
    label: "Menu de categorias",
    description: "Menu cujas opções têm o ID da categoria como valor",
    on: "select",
  });
  for (const a of panel.customActions ?? []) {
    if (a?.customId) actions.push({ id: a.customId, label: `Botão custom: ${a.customId}`, on: "button" });
  }
  return actions;
}

/** custom_ids que a mensagem precisa ter para todas as categorias funcionarem. */
export function ticketRequiredActions(panel: TicketPanelLike, message: V2Message): string[] {
  const cats = usableCategories(panel);
  const used = new Set(collectCustomIds(message.components ?? []));
  if (used.has(ticketSelectId(panel.panelId))) return [ticketSelectId(panel.panelId), ...cats.map((c) => trunc(c.id, 50))];
  return cats.map((c) => ticketButtonId(panel.panelId, c.id));
}

const asArray = (v: unknown): Component[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Component[]) : []);

/**
 * Garante que todo botão/menu da mensagem é tratado pelo bot (senão o clique dá "Esta interação falhou").
 * Devolve a lista de problemas em português; vazia = pode publicar.
 */
export function validateTicketV2(message: V2Message, panel: TicketPanelLike): string[] {
  const problems: string[] = [];
  const categoryIds = new Set(usableCategories(panel).map((c) => trunc(c.id, 50)));
  const buttonIds = new Set(usableCategories(panel).map((c) => ticketButtonId(panel.panelId, c.id)));
  for (const a of panel.customActions ?? []) if (a?.customId) buttonIds.add(a.customId);
  const selectId = ticketSelectId(panel.panelId);

  const visit = (list: Component[]) => {
    for (const c of list) {
      if (c.type === CT.Button && Number(c.style) !== 5) {
        const id = String(c.custom_id ?? "");
        if (!buttonIds.has(id)) problems.push(`O botão "${trunc(c.label, 40) || id}" usa o ID "${id}", que o bot não reconhece. Escolha uma ação da lista.`);
      } else if (c.type === CT.StringSelect) {
        if (c.custom_id !== selectId) problems.push(`O menu usa o ID "${String(c.custom_id)}". Use "${selectId}".`);
        for (const o of asArray(c.options)) {
          if (!categoryIds.has(String(o.value))) problems.push(`A opção "${trunc(o.label, 40)}" tem valor "${String(o.value)}", que não é o ID de uma categoria.`);
        }
      } else if (c.type !== CT.Button && [5, 6, 7, 8].includes(c.type)) {
        problems.push("Menus de usuário, cargo, mencionável e canal não são tratados pelo sistema de tickets.");
      }
      visit(asArray(c.components));
      if (c.accessory && typeof c.accessory === "object") visit([c.accessory as Component]);
    }
  };
  visit(message.components ?? []);
  return Array.from(new Set(problems));
}
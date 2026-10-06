"use client";

// Builder de mensagens Components V2 (pacote discord-builder) ligado ao painel de tickets:
// as categorias viram ações no campo "ID" e o servidor tem nomes de canais/cargos para a prévia.
import { useMemo } from "react";
import { MessageBuilder, type V2Message } from "discord-builder";
import "discord-builder/styles.css";
import "./ticket-builder-theme.css";
import { toast } from "sonner";
import { ListPlus, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildCategoryRows, builderActions, embedToV2, ticketRequiredActions, type TicketPanelLike } from "@/lib/ticketV2";

interface Props {
  panel: TicketPanelLike;
  value: V2Message;
  onChange: (value: V2Message) => void;
  channels?: { id: string; name: string }[];
  roles?: { id: string; name: string; color?: number | string | null }[];
}

const roleColor = (color: unknown) => (typeof color === "number" && color > 0 ? `#${color.toString(16).padStart(6, "0")}` : undefined);

export default function TicketMessageBuilder({ panel, value, onChange, channels = [], roles = [] }: Props) {
  const actions = useMemo(() => builderActions(panel), [panel]);
  const requiredActions = useMemo(() => ticketRequiredActions(panel, value), [panel, value]);
  const mentions = useMemo(
    () => ({
      channels: Object.fromEntries(channels.map((c) => [c.id, c.name])),
      roles: Object.fromEntries(roles.map((r) => [r.id, { name: r.name, color: roleColor(r.color) }])),
    }),
    [channels, roles]
  );

  const convertFromEmbed = () => {
    if (value.components.length && !confirm("Substituir a mensagem atual pelo embed convertido?")) return;
    onChange(embedToV2(panel));
    toast.success("Embed convertido para Mensagem V2.");
  };

  const insertCategories = () => {
    const rows = buildCategoryRows(panel);
    if (!rows.length) {
      toast.error("Crie ao menos uma categoria com nome ou emoji na aba Categorias.");
      return;
    }
    onChange({ components: [...value.components, ...rows] });
    toast.success(panel.componentType === "select" ? "Menu de categorias inserido." : "Botões das categorias inseridos.");
  };

  return (
    <div className="space-y-4">
      <div data-tour="v2-toolbar" className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={convertFromEmbed} className="bg-zinc-900/50 border-zinc-800 h-9 gap-2">
          <Wand2 className="w-4 h-4" /> Converter do embed
        </Button>
        <Button variant="outline" size="sm" onClick={insertCategories} className="bg-zinc-900/50 border-zinc-800 h-9 gap-2">
          <ListPlus className="w-4 h-4" /> Inserir categorias
        </Button>
        <span className="text-[11px] text-zinc-500">
          {panel.componentType === "select" ? "Menu de seleção" : "Botões"} · {panel.categories?.length ?? 0} categoria(s)
        </span>
      </div>

      <div data-tour="v2-builder">
        <MessageBuilder
          value={value}
          onChange={onChange}
          actions={actions}
          requiredActions={requiredActions}
          mentions={mentions}
          botName="Shiro Tickets"
          botAvatar="https://i.imgur.com/8yhxfpq.png"
          locale="pt-BR"
          className="ticket-dcb"
        />
      </div>
    </div>
  );
}
"use client";

import React, { useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { motion } from "framer-motion";
import {
  Hash, MessagesSquare, FolderTree, Type, Palette, Image as ImageIcon, BellRing, BellOff,
  MousePointerClick, Lock, Wand2, Info, Eye, UserCheck, Layers,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ITicketConfig, ITicketWelcome, TicketMode } from "@/models/TicketConfig";
import {
  TICKET_DEFAULTS, TEMPLATE_VARIABLES, formatTicketName, renderTemplate, type TicketTemplateVars,
} from "@/lib/ticketTemplate";

type Config = Partial<ITicketConfig>;
type DiscordChannel = { id: string; name: string; type: number };

const INHERIT = "__inherit";
const SAME_AS_PANEL = "__same";
const SHIRO_AVATAR = "https://i.imgur.com/8yhxfpq.png";

// ---------- helpers ----------

function Toggle({ checked, onChange, disabled, id }: { checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50",
        checked ? "bg-indigo-600" : "bg-zinc-700",
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
      )}
    >
      <span className={cn("pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-lg transition-transform duration-200", checked ? "translate-x-5" : "translate-x-0")} />
    </button>
  );
}

function SectionTitle({ icon: Icon, children }: { icon: any; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="w-4 h-4 text-indigo-500" />
      <Label className="text-xs uppercase tracking-wider text-indigo-500 font-bold">{children}</Label>
    </div>
  );
}

/** Chips clicáveis que inserem a variável na posição do cursor. */
function VariableChips({ context, onInsert }: { context: "inName" | "inMessage" | "inClaim"; onInsert: (token: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {TEMPLATE_VARIABLES.filter(v => v[context]).map(v => (
        <button
          key={v.key}
          type="button"
          title={v.label}
          onMouseDown={e => e.preventDefault()}
          onClick={() => onInsert(`{${v.key}}`)}
          className="group/chip text-[10px] font-mono px-2 py-1 rounded-md bg-zinc-950/70 border border-zinc-800 text-indigo-300 hover:border-indigo-500/60 hover:bg-indigo-500/10 hover:-translate-y-px transition-all"
        >
          {`{${v.key}}`}
          <span className="ml-1.5 font-sans text-zinc-500 group-hover/chip:text-zinc-300 hidden sm:inline">{v.label}</span>
        </button>
      ))}
    </div>
  );
}

function useInsertAtCursor<T extends HTMLInputElement | HTMLTextAreaElement>(value: string, setValue: (v: string) => void) {
  const ref = useRef<T>(null);
  const insert = (token: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + token + value.slice(end);
    setValue(next);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = start + token.length;
      el.setSelectionRange(pos, pos);
    });
  };
  return { ref, insert };
}

function getWelcome(config: Config): ITicketWelcome {
  return config.ticketWelcome || {};
}

function sampleVars(config: Config, user: any, serverRoles: any[]): TicketTemplateVars {
  const username = String(user?.username || "usuario");
  const displayName = String(user?.global_name || user?.globalName || username);
  const firstCat = config.categories?.[0];
  const firstRoleId = firstCat?.roleId?.split(",")[0]?.trim();
  const role = serverRoles.find((r: any) => r.id === firstRoleId);
  return {
    user: `@${displayName}`,
    username,
    displayName,
    id: String(user?.id || "123456789012345678"),
    category: firstCat?.name || "Suporte",
    panel: config.panelId || "main",
    number: "0001",
    server: "Seu Servidor",
    support: `@${role?.name || "Equipe"}`,
    staff: "moderador",
  };
}

/** Destaca menções (@nome) como no Discord. */
function withMentions(children: React.ReactNode): React.ReactNode {
  return React.Children.map(children, child => {
    if (typeof child !== "string") return child;
    return child.split(/(@[^\s.,!?;:]+)/g).map((part, i) =>
      part.startsWith("@") && part.length > 1
        ? <span key={i} className="px-1 rounded bg-[#5865f2]/30 text-[#c9cdfb] font-medium">{part}</span>
        : part
    );
  });
}

// ---------- aba de configuração ----------

export function TicketAppearanceTab({ config, setConfig, serverCategories }: {
  config: Config;
  setConfig: (c: Config) => void;
  serverCategories: DiscordChannel[];
}) {
  const mode: TicketMode = config.ticketMode === "channel" ? "channel" : "thread";
  const welcome = getWelcome(config);
  const setWelcome = (patch: Partial<ITicketWelcome>) => setConfig({ ...config, ticketWelcome: { ...welcome, ...patch } });

  const nameTpl = config.ticketNameTemplate ?? "";
  const claimTpl = config.ticketClaimNameTemplate ?? "";
  const titleTpl = welcome.title ?? "";
  const messageTpl = welcome.message ?? "";

  const nameField = useInsertAtCursor<HTMLInputElement>(nameTpl, v => setConfig({ ...config, ticketNameTemplate: v }));
  const claimField = useInsertAtCursor<HTMLInputElement>(claimTpl, v => setConfig({ ...config, ticketClaimNameTemplate: v }));
  const titleField = useInsertAtCursor<HTMLInputElement>(titleTpl, v => setWelcome({ title: v }));
  const messageField = useInsertAtCursor<HTMLTextAreaElement>(messageTpl, v => setWelcome({ message: v }));

  const vars = sampleVars(config, null, []);
  const exampleName = formatTicketName(nameTpl || TICKET_DEFAULTS.nameTemplate, vars, mode);
  const exampleClaim = formatTicketName(claimTpl || TICKET_DEFAULTS.claimNameTemplate, vars, mode);

  const modes: { value: TicketMode; title: string; desc: string; icon: any; perm: string }[] = [
    { value: "thread", title: "Tópico Privado", desc: "Cria um tópico privado dentro do canal do painel. Leve e organizado.", icon: MessagesSquare, perm: "Gerenciar Tópicos" },
    { value: "channel", title: "Canal de Texto", desc: "Cria um canal próprio com permissões só para o autor e a equipe.", icon: Hash, perm: "Gerenciar Canais e Permissões" },
  ];

  const accent = welcome.color || config.embedColor || "#5865f2";

  return (
    <div className="space-y-6">
      {/* Modo de criação */}
      <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm shadow-xl">
        <CardHeader>
          <CardTitle className="text-xl font-heading">Criação do Ticket</CardTitle>
          <CardDescription>Escolha onde o atendimento acontece. Cada categoria pode sobrescrever isso na aba Categorias.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {modes.map(m => {
              const active = mode === m.value;
              return (
                <motion.button
                  key={m.value}
                  id={`ticket-mode-${m.value}`}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setConfig({ ...config, ticketMode: m.value })}
                  className={cn(
                    "relative text-left p-4 rounded-xl border transition-colors overflow-hidden",
                    active
                      ? "border-indigo-500/60 bg-gradient-to-br from-indigo-500/15 via-indigo-500/5 to-transparent shadow-[0_0_0_1px_rgba(99,102,241,0.25),0_8px_30px_-12px_rgba(99,102,241,0.5)]"
                      : "border-zinc-800 bg-zinc-950/40 hover:border-zinc-700"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors", active ? "bg-indigo-500 text-white" : "bg-zinc-800 text-zinc-400")}>
                      <m.icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-zinc-100">{m.title}</span>
                        {active && <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold uppercase tracking-wider">Ativo</span>}
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">{m.desc}</p>
                      <p className="text-[10px] text-zinc-600">Permissão do bot: {m.perm}</p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {mode === "channel" && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-2">
              <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold flex items-center gap-1.5">
                <FolderTree className="w-3.5 h-3.5" /> Categoria do Discord para os canais
              </Label>
              <Select
                value={config.ticketParentId || SAME_AS_PANEL}
                onValueChange={v => setConfig({ ...config, ticketParentId: v === SAME_AS_PANEL ? "" : v })}
              >
                <SelectTrigger id="ticket-parent-select" className="bg-zinc-950/50 border-zinc-800 h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                  <SelectItem value={SAME_AS_PANEL}>Mesma categoria do canal do painel</SelectItem>
                  {serverCategories.map(c => (
                    <SelectItem key={c.id} value={c.id}>📁 {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-zinc-500">O canal fica visível apenas para o autor, a equipe da categoria e os administradores do painel.</p>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Nomeação */}
      <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm shadow-xl">
        <CardHeader>
          <CardTitle className="text-xl font-heading flex items-center gap-2"><Type className="w-5 h-5 text-indigo-400" /> Nomeação</CardTitle>
          <CardDescription>Use variáveis para montar o nome. Clique numa variável para inserir onde está o cursor.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2.5">
            <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Nome ao abrir</Label>
            <Input
              id="ticket-name-template"
              ref={nameField.ref}
              value={nameTpl}
              maxLength={100}
              onChange={e => setConfig({ ...config, ticketNameTemplate: e.target.value })}
              placeholder={TICKET_DEFAULTS.nameTemplate}
              className="bg-zinc-950/50 border-zinc-800 font-mono"
            />
            <VariableChips context="inName" onInsert={nameField.insert} />
            <NamePreview mode={mode} name={exampleName} />
          </div>

          <div className="space-y-2.5 pt-4 border-t border-zinc-800/50">
            <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5" /> Nome ao ser assumido
            </Label>
            <Input
              id="ticket-claim-template"
              ref={claimField.ref}
              value={claimTpl}
              maxLength={100}
              onChange={e => setConfig({ ...config, ticketClaimNameTemplate: e.target.value })}
              placeholder={TICKET_DEFAULTS.claimNameTemplate}
              className="bg-zinc-950/50 border-zinc-800 font-mono"
            />
            <VariableChips context="inClaim" onInsert={claimField.insert} />
            <NamePreview mode={mode} name={exampleClaim} />
          </div>

          {mode === "channel" && (
            <div className="flex gap-2 text-[11px] text-zinc-500 bg-zinc-950/40 border border-zinc-800/60 rounded-lg p-3">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-400" />
              Canais de texto não aceitam espaços nem maiúsculas: o Discord converte automaticamente (como na prévia acima). O Discord também limita renomear um canal a 2 vezes a cada 10 minutos.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Aparência */}
      <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm shadow-xl">
        <CardHeader>
          <CardTitle className="text-xl font-heading flex items-center gap-2"><Wand2 className="w-5 h-5 text-indigo-400" /> Mensagem de Boas-vindas</CardTitle>
          <CardDescription>A primeira mensagem enviada dentro do ticket. A prévia ao lado atualiza em tempo real.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2.5">
            <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Título</Label>
            <Input
              id="ticket-welcome-title"
              ref={titleField.ref}
              value={titleTpl}
              maxLength={200}
              onChange={e => setWelcome({ title: e.target.value })}
              placeholder={TICKET_DEFAULTS.welcomeTitle}
              className="bg-zinc-950/50 border-zinc-800"
            />
          </div>

          <div className="space-y-2.5">
            <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Mensagem (Markdown)</Label>
            <Textarea
              id="ticket-welcome-message"
              ref={messageField.ref}
              value={messageTpl}
              maxLength={2000}
              onChange={e => setWelcome({ message: e.target.value })}
              placeholder={TICKET_DEFAULTS.welcomeMessage}
              className="bg-zinc-950/50 border-zinc-800 min-h-[120px] resize-y"
            />
            <VariableChips context="inMessage" onInsert={token => (document.activeElement === titleField.ref.current ? titleField.insert(token) : messageField.insert(token))} />
            <p className="text-[10px] text-zinc-600">As respostas do formulário da categoria aparecem automaticamente abaixo da mensagem.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-zinc-800/50">
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold flex items-center gap-1.5"><Palette className="w-3.5 h-3.5" /> Cor de destaque</Label>
              <div className="flex items-center gap-2">
                <label className="relative w-10 h-10 rounded-lg border border-zinc-800 overflow-hidden cursor-pointer shrink-0 shadow-inner" style={{ background: accent }}>
                  <input
                    id="ticket-welcome-color-picker"
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(accent) ? accent : "#5865f2"}
                    onChange={e => setWelcome({ color: e.target.value })}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </label>
                <Input
                  id="ticket-welcome-color"
                  value={welcome.color || ""}
                  maxLength={20}
                  onChange={e => setWelcome({ color: e.target.value })}
                  placeholder={`${config.embedColor || "#5865f2"} (cor do painel)`}
                  className="bg-zinc-950/50 border-zinc-800 font-mono"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5" /> Banner (URL da imagem)</Label>
              <Input
                id="ticket-welcome-image"
                value={welcome.image || ""}
                maxLength={2048}
                onChange={e => setWelcome({ image: e.target.value })}
                placeholder="https://..."
                className="bg-zinc-950/50 border-zinc-800"
              />
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-zinc-800/50">
            <SectionTitle icon={welcome.mentionSupport !== false ? BellRing : BellOff}>Notificações</SectionTitle>
            <div className="bg-zinc-950/30 p-4 rounded-xl border border-zinc-800/50 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <Label className="text-sm font-semibold text-zinc-200">Notificar a equipe ao abrir</Label>
                <p className="text-[11px] text-zinc-500">Desativado: {"{support}"} ainda aparece na mensagem, mas sem notificar ninguém da equipe.</p>
              </div>
              <Toggle id="ticket-mention-support" checked={welcome.mentionSupport !== false} onChange={v => setWelcome({ mentionSupport: v })} />
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-zinc-800/50">
            <SectionTitle icon={MousePointerClick}>Botões do Ticket</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {([
                { key: "showClaim", label: "👋 Assumir Ticket", desc: "Equipe assume o atendimento" },
                { key: "showAddMember", label: "👤 Adicionar Membro", desc: "Adiciona pessoas ao ticket" },
                { key: "showCall", label: "🔊 Criar Call", desc: "Cria um canal de voz privado" },
              ] as const).map(b => (
                <div key={b.key} className="bg-zinc-950/30 p-3 rounded-xl border border-zinc-800/50 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-200">{b.label}</p>
                    <p className="text-[10px] text-zinc-500">{b.desc}</p>
                  </div>
                  <Toggle id={`ticket-btn-${b.key}`} checked={welcome[b.key] !== false} onChange={v => setWelcome({ [b.key]: v })} />
                </div>
              ))}
              <div className="bg-zinc-950/30 p-3 rounded-xl border border-zinc-800/50 flex items-center justify-between gap-3 opacity-80">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-200">🔒 Fechar Ticket</p>
                  <p className="text-[10px] text-zinc-500 flex items-center gap-1"><Lock className="w-2.5 h-2.5" /> Sempre ativo, para nenhum ticket ficar preso</p>
                </div>
                <Toggle checked disabled />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function NamePreview({ mode, name }: { mode: TicketMode; name: string }) {
  const Icon = mode === "channel" ? Hash : MessagesSquare;
  return (
    <div className="flex items-center gap-2 text-xs">
      <Eye className="w-3.5 h-3.5 text-zinc-600" />
      <span className="text-zinc-500">Exemplo:</span>
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#2b2d31] border border-black/30 text-zinc-200 font-medium max-w-full truncate">
        <Icon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        <span className="truncate">{name}</span>
      </span>
    </div>
  );
}

// ---------- override por categoria ----------

export function CategoryTicketOverride({ cat, index, config, setConfig, serverCategories }: {
  cat: any;
  index: number;
  config: Config;
  setConfig: (c: Config) => void;
  serverCategories: DiscordChannel[];
}) {
  const panelMode: TicketMode = config.ticketMode === "channel" ? "channel" : "thread";
  const override = cat.ticketMode === "channel" || cat.ticketMode === "thread" ? cat.ticketMode : "";
  const effective: TicketMode = override || panelMode;

  const update = (patch: any) => {
    const newCats = [...(config.categories || [])];
    newCats[index] = { ...newCats[index], ...patch };
    setConfig({ ...config, categories: newCats });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest flex items-center gap-1"><Layers className="w-3 h-3" /> Tipo de Ticket</Label>
        <Select value={override || INHERIT} onValueChange={v => update({ ticketMode: v === INHERIT ? "" : v })}>
          <SelectTrigger id={`cat-${cat.id}-mode`} className="bg-zinc-950/50 border-zinc-800 h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
            <SelectItem value={INHERIT}>Padrão do painel ({panelMode === "channel" ? "Canal de Texto" : "Tópico Privado"})</SelectItem>
            <SelectItem value="thread">Tópico Privado</SelectItem>
            <SelectItem value="channel">Canal de Texto</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {effective === "channel" && (
        <div className="space-y-1.5">
          <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest flex items-center gap-1"><FolderTree className="w-3 h-3" /> Categoria do Discord</Label>
          <Select value={cat.ticketParentId || INHERIT} onValueChange={v => update({ ticketParentId: v === INHERIT ? "" : v })}>
            <SelectTrigger id={`cat-${cat.id}-parent`} className="bg-zinc-950/50 border-zinc-800 h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
              <SelectItem value={INHERIT}>Padrão do painel</SelectItem>
              {serverCategories.map(c => (
                <SelectItem key={c.id} value={c.id}>📁 {c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}

// ---------- prévia ----------

export function TicketWelcomePreview({ config, user, serverRoles }: { config: Config; user: any; serverRoles: any[] }) {
  const mode: TicketMode = config.ticketMode === "channel" ? "channel" : "thread";
  const welcome = getWelcome(config);
  const vars = sampleVars(config, user, serverRoles);
  const accent = welcome.color || config.embedColor || "#5865f2";
  const title = renderTemplate(welcome.title || TICKET_DEFAULTS.welcomeTitle, vars);
  const message = renderTemplate(welcome.message || TICKET_DEFAULTS.welcomeMessage, vars);
  const channelName = formatTicketName(config.ticketNameTemplate || TICKET_DEFAULTS.nameTemplate, vars, mode);
  const claimName = formatTicketName(config.ticketClaimNameTemplate || TICKET_DEFAULTS.claimNameTemplate, vars, mode);
  const avatar = user?.id && user?.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128` : "https://cdn.discordapp.com/embed/avatars/0.png";
  const ChannelIcon = mode === "channel" ? Hash : MessagesSquare;

  const row1 = [
    welcome.showClaim !== false && { label: "Assumir Ticket", emoji: "👋", cls: "bg-[#5865f2] hover:bg-[#4752c4]" },
    { label: "Fechar Ticket", emoji: "🔒", cls: "bg-[#da373c] hover:bg-[#a12828]" },
  ].filter(Boolean) as { label: string; emoji: string; cls: string }[];
  const row2 = [
    welcome.showAddMember !== false && { label: "Adicionar Membro", emoji: "👤", cls: "bg-[#4e5058] hover:bg-[#6d6f78]" },
    welcome.showCall !== false && { label: "Criar Call", emoji: "🔊", cls: "bg-[#4e5058] hover:bg-[#6d6f78]" },
  ].filter(Boolean) as { label: string; emoji: string; cls: string }[];

  const md = {
    p: ({ children }: any) => <p className="mb-1 last:mb-0">{withMentions(children)}</p>,
    li: ({ children }: any) => <li>{withMentions(children)}</li>,
    strong: ({ children }: any) => <strong className="font-bold text-white">{withMentions(children)}</strong>,
  };

  return (
    <motion.div key="ticket-preview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="flex items-center gap-2 mb-2 ml-1">
        <Eye className="w-4 h-4 text-zinc-500" />
        <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Prévia do Ticket</span>
      </div>

      <div className="bg-[#313338] rounded-xl overflow-hidden shadow-2xl border border-black/30 font-sans">
        <div className="flex items-center gap-2 px-4 h-12 border-b border-black/30 bg-[#313338] shadow-sm">
          <ChannelIcon className="w-5 h-5 text-zinc-400 shrink-0" />
          <motion.span key={channelName} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="font-semibold text-white text-[15px] truncate">{channelName}</motion.span>
          <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-zinc-900/60 text-zinc-400 border border-zinc-700/50 shrink-0">
            {mode === "channel" ? "Canal de texto" : "Tópico privado"}
          </span>
        </div>

        <div className="p-5 flex gap-3.5">
          <img src={SHIRO_AVATAR} alt="Shiro Tickets" className="w-10 h-10 rounded-full shrink-0 shadow object-cover border border-zinc-800/80" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-bold text-white text-[15px]">Shiro Tickets</span>
              <span className="bg-[#5865f2] text-[10px] text-white px-1.5 py-0.5 rounded-sm font-bold tracking-wide">BOT</span>
              <span className="text-xs text-zinc-400">Hoje às 12:00</span>
            </div>

            <div className="rounded-lg bg-[#2b2d31] border border-black/20 overflow-hidden flex shadow-inner">
              <div className="w-1 shrink-0 transition-colors" style={{ background: accent }} />
              <div className="flex-1 min-w-0 p-4 space-y-3">
                <div className="flex gap-4">
                  <div className="flex-1 min-w-0 text-sm text-zinc-200 leading-relaxed break-words">
                    <h2 className="text-lg font-bold text-white mb-1.5 leading-snug">{withMentions(title)}</h2>
                    <div className="discord-markdown">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={md}>{message}</ReactMarkdown>
                    </div>
                    <p className="mt-3 font-bold text-white">Informações Enviadas:</p>
                    <p className="text-zinc-400 text-[13px]">Respostas do formulário aparecem aqui.</p>
                  </div>
                  <img src={avatar} alt="" className="w-16 h-16 rounded-lg object-cover shrink-0" />
                </div>

                {welcome.image && (
                  <img src={welcome.image} alt="Banner" className="rounded-lg w-full max-h-[260px] object-cover" onError={e => ((e.target as HTMLImageElement).style.display = "none")} />
                )}

                <div className="h-px bg-zinc-700/50" />

                {[row1, row2].filter(r => r.length > 0).map((row, i) => (
                  <div key={i} className="flex flex-wrap gap-2">
                    {row.map(b => (
                      <motion.div layout key={b.label} className={cn("text-white px-4 py-1.5 rounded-md text-sm font-medium flex items-center gap-1.5 cursor-pointer transition-colors", b.cls)}>
                        <span>{b.emoji}</span>{b.label}
                      </motion.div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm">
        <CardContent className="px-4 py-3 space-y-2 text-[11px] text-zinc-400">
          <div className="flex items-center gap-2">
            <UserCheck className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>Ao ser assumido vira</span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#2b2d31] text-zinc-200 font-medium truncate"><ChannelIcon className="w-3 h-3 text-zinc-500" />{claimName}</span>
          </div>
          <div className="flex items-center gap-2">
            {welcome.mentionSupport !== false ? <BellRing className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <BellOff className="w-3.5 h-3.5 text-zinc-500 shrink-0" />}
            <span>{welcome.mentionSupport !== false ? "A equipe de suporte será notificada ao abrir." : "A equipe não será notificada (menção silenciosa)."}</span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

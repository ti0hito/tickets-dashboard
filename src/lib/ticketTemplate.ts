/**
 * Templates de nome e mensagem dos tickets.
 * Mantenha em sincronia com shiro-main-final/src/utils/ticketTemplate.ts (mesma lógica no bot).
 */

export type TicketMode = "thread" | "channel";

export const TICKET_DEFAULTS = {
  nameTemplate: "ticket-{username}-{category}",
  claimNameTemplate: "✅-{staff}",
  welcomeTitle: "🎫 Ticket: {category}",
  welcomeMessage: "Olá {user}, seu ticket foi aberto com sucesso!\nAguarde o atendimento da nossa equipe: {support}.",
} as const;

export interface TicketTemplateVars {
  /** Menção do autor (em nomes de canal vira o username). */
  user: string;
  username: string;
  displayName: string;
  id: string;
  category: string;
  panel: string;
  /** Número sequencial já formatado (0001). */
  number: string;
  server: string;
  /** Menção da equipe de suporte da categoria. */
  support: string;
  /** Quem assumiu o ticket (só no nome ao assumir). */
  staff: string;
}

/** Variáveis exibidas no dashboard, por contexto. */
export const TEMPLATE_VARIABLES: { key: keyof TicketTemplateVars; label: string; inName: boolean; inMessage: boolean; inClaim: boolean }[] = [
  { key: "number", label: "Número do ticket (0001)", inName: true, inMessage: true, inClaim: true },
  { key: "username", label: "Username do autor", inName: true, inMessage: true, inClaim: true },
  { key: "displayName", label: "Apelido do autor", inName: true, inMessage: true, inClaim: true },
  { key: "category", label: "Nome da categoria", inName: true, inMessage: true, inClaim: true },
  { key: "id", label: "ID do autor", inName: true, inMessage: true, inClaim: true },
  { key: "panel", label: "ID do painel", inName: true, inMessage: true, inClaim: true },
  { key: "staff", label: "Quem assumiu", inName: false, inMessage: false, inClaim: true },
  { key: "user", label: "Menção do autor", inName: false, inMessage: true, inClaim: false },
  { key: "support", label: "Menção da equipe", inName: false, inMessage: true, inClaim: false },
  { key: "server", label: "Nome do servidor", inName: false, inMessage: true, inClaim: false },
];

export function formatTicketNumber(n: number | undefined | null): string {
  return String(Math.max(0, Number(n) || 0)).padStart(4, "0");
}

/** Mantém letras, números, emojis, "_" e "-" (o que o Discord aceita em canais de texto). */
const INVALID_CHANNEL_CHARS = new RegExp("[^\\p{L}\\p{N}\\p{Extended_Pictographic}\\uFE0F_-]", "gu");

export function renderTemplate(template: string, vars: Partial<TicketTemplateVars>): string {
  return String(template || "").replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = (vars as Record<string, string | undefined>)[key];
    return value !== undefined && value !== null ? String(value) : match;
  });
}

/**
 * Gera o nome do canal/tópico. Canais de texto seguem as regras do Discord
 * (minúsculas, sem espaços); tópicos aceitam texto livre.
 */
export function formatTicketName(template: string, vars: Partial<TicketTemplateVars>, mode: TicketMode): string {
  const nameVars = { ...vars, user: vars.username, support: "", server: "" };
  let name = renderTemplate(template || TICKET_DEFAULTS.nameTemplate, nameVars).trim();

  if (mode === "channel") {
    name = name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(INVALID_CHANNEL_CHARS, "")
      .replace(/-{2,}/g, "-")
      .replace(/^-+|-+$/g, "");
  } else {
    name = name.replace(/\s{2,}/g, " ");
  }

  name = name.slice(0, 100);
  return name || `ticket-${vars.number || "0000"}`;
}

// Criação, limpeza, validação e envio de mensagens Components V2.
// Sem dependência de React: pode rodar no navegador, no servidor ou num bot.
import { CT, IS_COMPONENTS_V2, LIMITS, SELECT_TYPES } from './constants';
import type { CleanOptions, Component, V2Message, ValidateOptions } from './types';

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
export const asList = (v: unknown): Component[] => (Array.isArray(v) ? (v.filter(isObj) as Component[]) : []);

const VARIABLE = /\{[\w.-]{1,40}\}/;

// ---------- utilidades ----------

/** Só aceita http(s). Com `allowVariables`, aceita também links com {variavel} (resolvidos depois). */
export function safeUrl(v: unknown, max: number = LIMITS.url, allowVariables = false): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim().slice(0, max);
  if (allowVariables && VARIABLE.test(s) && (/^\{[\w.-]+\}/.test(s) || /^https?:\/\//i.test(s))) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** "#5865f2", "5865f2" ou número → número da API. */
export function colorToInt(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 0xffffff) return v;
  if (typeof v !== 'string') return undefined;
  const m = /^#?([0-9a-f]{6})$/i.exec(v.trim());
  return m ? parseInt(m[1], 16) : undefined;
}

export function intToHex(v: unknown): string | undefined {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 0xffffff ? `#${v.toString(16).padStart(6, '0')}` : undefined;
}

let seq = 0;
/** custom_id único e legível para botões e menus novos. */
export const newCustomId = (prefix = 'btn') => `${prefix}:${Date.now().toString(36)}${(seq++).toString(36)}`;

// ---------- emoji ----------

export interface Emoji {
  id?: string;
  name?: string;
  animated?: boolean;
}

/** "😀", "<:nome:123>" ou "<a:nome:123>" → objeto de emoji da API. */
export function parseEmoji(text: string): Emoji | undefined {
  const t = text.trim();
  if (!t) return undefined;
  const m = /^<(a)?:(\w{2,32}):(\d{17,20})>$/.exec(t);
  if (m) return { id: m[3], name: m[2], animated: Boolean(m[1]) || undefined };
  return { name: t.slice(0, 32) };
}

/**
 * Verifica se a mensagem contém componentes interativos (botões de ação ou menus de seleção).
 * Webhooks comuns (não criados por uma aplicação/bot) não conseguem receber interações do Discord.
 */
export function hasInteractiveComponents(input: V2Message | Component[]): boolean {
  const list = Array.isArray(input) ? input : asList((input as V2Message)?.components);
  return list.some(
    (c) =>
      (c.type === CT.Button && Number(c.style) !== 5) ||
      SELECT_TYPES.includes(c.type) ||
      hasInteractiveComponents(asList(c.components)) ||
      (c.accessory && typeof c.accessory === 'object' ? hasInteractiveComponents([c.accessory as Component]) : false)
  );
}

export function emojiText(e: unknown): string {
  if (!isObj(e)) return '';
  if (e.id) return `<${e.animated ? 'a' : ''}:${e.name ?? 'emoji'}:${e.id}>`;
  return typeof e.name === 'string' ? e.name : '';
}

export function emojiUrl(e: unknown): string | undefined {
  return isObj(e) && typeof e.id === 'string' && /^\d+$/.test(e.id) ? `https://cdn.discordapp.com/emojis/${e.id}.${e.animated ? 'gif' : 'png'}?size=48` : undefined;
}

function cleanEmoji(e: unknown): Emoji | undefined {
  if (!isObj(e)) return undefined;
  const out: Emoji = {};
  if (typeof e.id === 'string' && /^\d{17,20}$/.test(e.id)) out.id = e.id;
  if (typeof e.name === 'string' && e.name) out.name = e.name.slice(0, 32);
  if (e.animated === true) out.animated = true;
  return out.id || out.name ? out : undefined;
}

// ---------- criação ----------

/** Bloco novo com valores que já aparecem bonitos na prévia. */
export function createComponent(type: number, accent = 0x5865f2): Component {
  switch (type) {
    case CT.Container:
      return { type, accent_color: accent, components: [{ type: CT.TextDisplay, content: '## Título\nEscreva aqui.' }] };
    case CT.TextDisplay:
      return { type, content: 'Texto com **markdown**.' };
    case CT.Section:
      return {
        type,
        components: [{ type: CT.TextDisplay, content: '**Título da seção**\nDescrição curta.' }],
        accessory: { type: CT.Thumbnail, media: { url: 'https://cdn.discordapp.com/embed/avatars/0.png' } },
      };
    case CT.MediaGallery:
      return { type, items: [{ media: { url: 'https://cdn.discordapp.com/embed/avatars/1.png' } }] };
    case CT.Separator:
      return { type, divider: true, spacing: 1 };
    case CT.ActionRow:
      return { type, components: [createComponent(CT.Button)] };
    case CT.Thumbnail:
      return { type, media: { url: 'https://cdn.discordapp.com/embed/avatars/0.png' } };
    case CT.Button:
      return { type, style: 5, label: 'Abrir link', url: 'https://discord.com' };
    case CT.StringSelect:
      return {
        type,
        custom_id: newCustomId('menu'),
        placeholder: 'Escolha uma opção',
        options: [
          { label: 'Opção 1', value: 'opcao-1' },
          { label: 'Opção 2', value: 'opcao-2' },
        ],
      };
    default:
      return { type, custom_id: newCustomId('menu'), placeholder: 'Escolha…' };
  }
}

// ---------- limpeza ----------

function cleanMedia(v: unknown, opts: CleanOptions) {
  if (!isObj(v)) return undefined;
  const url = safeUrl(v.url, LIMITS.url, opts.allowVariablesInUrls);
  return url ? { url } : undefined;
}

function cleanButton(c: Raw, opts: CleanOptions): Component | null {
  const style = [1, 2, 3, 4, 5].includes(Number(c.style)) ? Number(c.style) : 2;
  const out: Component = { type: CT.Button, style };
  const label = str(c.label, LIMITS.label);
  if (label) out.label = label;
  const emoji = cleanEmoji(c.emoji);
  if (emoji) out.emoji = emoji;
  if (c.disabled === true) out.disabled = true;
  if (style === 5) {
    const url = safeUrl(c.url, LIMITS.url, opts.allowVariablesInUrls);
    if (!url) return null;
    out.url = url;
  } else out.custom_id = str(c.custom_id, LIMITS.customId) || newCustomId('btn');
  if (!out.label && !out.emoji) out.label = 'Botão';
  return out;
}

function cleanSelect(c: Raw): Component {
  const type = Number(c.type);
  const out: Component = { type, custom_id: str(c.custom_id, LIMITS.customId) || newCustomId('menu') };
  const placeholder = str(c.placeholder, 150);
  if (placeholder) out.placeholder = placeholder;
  const min = Number(c.min_values);
  const max = Number(c.max_values);
  if (Number.isInteger(min) && min >= 0 && min <= 25) out.min_values = min;
  if (Number.isInteger(max) && max >= 1 && max <= 25) out.max_values = max;
  if (c.disabled === true) out.disabled = true;
  if (type === CT.StringSelect) {
    out.options = asList(c.options)
      .map((o) => {
        const opt: Raw = { label: str(o.label, 100) || 'Opção', value: str(o.value, 100) || str(o.label, 100) || 'opcao' };
        const d = str(o.description, 100);
        if (d) opt.description = d;
        const e = cleanEmoji(o.emoji);
        if (e) opt.emoji = e;
        if (o.default === true) opt.default = true;
        return opt;
      })
      .slice(0, LIMITS.selectOptions);
  }
  if (type === CT.ChannelSelect && Array.isArray(c.channel_types)) out.channel_types = c.channel_types.filter((x) => Number.isInteger(x));
  return out;
}

/** Mantém só os campos conhecidos de cada tipo (o que vem do Discord traz ids, proxy_url etc.). */
export function cleanComponent(raw: unknown, opts: CleanOptions = {}): Component | null {
  if (!isObj(raw)) return null;
  const type = Number(raw.type);
  switch (type) {
    case CT.Container: {
      const out: Component = { type, components: cleanComponents(raw.components, opts).filter((c) => c.type !== CT.Container) };
      const color = colorToInt(raw.accent_color);
      if (color !== undefined) out.accent_color = color;
      if (raw.spoiler === true) out.spoiler = true;
      return out;
    }
    case CT.TextDisplay:
      return { type, content: str(raw.content, LIMITS.text) };
    case CT.Section: {
      const texts = cleanComponents(raw.components, opts).filter((x) => x.type === CT.TextDisplay).slice(0, LIMITS.sectionTexts);
      const acc = isObj(raw.accessory) ? cleanComponent(raw.accessory, opts) : null;
      const out: Component = { type, components: texts.length ? texts : [{ type: CT.TextDisplay, content: '' }] };
      if (acc && (acc.type === CT.Thumbnail || acc.type === CT.Button)) out.accessory = acc;
      return out;
    }
    case CT.Thumbnail: {
      const media = cleanMedia(raw.media, opts);
      if (!media) return null;
      const out: Component = { type, media };
      const d = str(raw.description, 1024);
      if (d) out.description = d;
      if (raw.spoiler === true) out.spoiler = true;
      return out;
    }
    case CT.MediaGallery: {
      const items = asList(raw.items)
        .map((it) => {
          const media = cleanMedia(it.media, opts);
          if (!media) return null;
          const o: Raw = { media };
          const d = str(it.description, 1024);
          if (d) o.description = d;
          if (it.spoiler === true) o.spoiler = true;
          return o;
        })
        .filter((x): x is Raw => x !== null)
        .slice(0, LIMITS.galleryItems);
      return items.length ? { type, items } : null;
    }
    case CT.Separator:
      return { type, divider: raw.divider !== false, spacing: Number(raw.spacing) === 2 ? 2 : 1 };
    case CT.ActionRow: {
      const children = asList(raw.components);
      const select = children.find((x) => SELECT_TYPES.includes(Number(x.type)));
      if (select) return { type, components: [cleanSelect(select)] };
      const buttons = children
        .filter((x) => Number(x.type) === CT.Button)
        .map((b) => cleanButton(b, opts))
        .filter((x): x is Component => x !== null)
        .slice(0, LIMITS.buttonsPerRow);
      return buttons.length ? { type, components: buttons } : null;
    }
    case CT.Button:
      return cleanButton(raw, opts);
    default:
      return SELECT_TYPES.includes(type) ? cleanSelect(raw) : null;
  }
}

export function cleanComponents(v: unknown, opts: CleanOptions = {}): Component[] {
  return asList(v)
    .map((c) => cleanComponent(c, opts))
    .filter((c): c is Component => c !== null);
}

/** Aceita { components }, { flags, components } ou um array e devolve uma mensagem limpa. */
export function normalizeMessage(input: unknown, opts: CleanOptions = {}): V2Message {
  const list = Array.isArray(input) ? input : isObj(input) ? input.components : [];
  return { components: cleanComponents(list, opts) };
}

// ---------- contagem e validação ----------

function walk(list: Component[], fn: (c: Component, path: string) => void, base = '') {
  list.forEach((c, i) => {
    const path = base ? `${base}.c.${i}` : String(i);
    fn(c, path);
    walk(asList(c.components), fn, path);
    if (isObj(c.accessory)) fn(c.accessory as Component, `${path}.a`);
  });
}

export function countComponents(list: Component[]): number {
  let n = 0;
  walk(list, () => n++);
  return n;
}

export function textLength(list: Component[]): number {
  let n = 0;
  walk(list, (c) => {
    if (c.type === CT.TextDisplay) n += String(c.content ?? '').length;
  });
  return n;
}

/** custom_ids de botões e menus da mensagem (inclui valores de opções de menus). */
export function collectCustomIds(list: Component[]): string[] {
  const ids: string[] = [];
  walk(list, (c) => {
    if (typeof c.custom_id === 'string') ids.push(c.custom_id);
    for (const o of asList(c.options)) if (typeof o.value === 'string') ids.push(o.value);
  });
  return ids;
}

export type IssueCode =
  | 'empty'
  | 'tooManyComponents'
  | 'tooMuchText'
  | 'emptyText'
  | 'emptyContainer'
  | 'sectionAccessory'
  | 'imageUrl'
  | 'buttonUrl'
  | 'buttonLabel'
  | 'selectOptions'
  | 'missingAction';

export interface ValidationIssue {
  code: IssueCode;
  path?: string;
  params?: Record<string, string | number>;
}

/** Problemas que fariam o Discord recusar a mensagem, mais as ações obrigatórias que faltam. */
export function validateMessage(message: V2Message, opts: ValidateOptions = {}): ValidationIssue[] {
  const list = message.components;
  const issues: ValidationIssue[] = [];
  if (!list.length) issues.push({ code: 'empty' });
  const total = countComponents(list);
  if (total > LIMITS.components) issues.push({ code: 'tooManyComponents', params: { count: total, max: LIMITS.components } });
  const chars = textLength(list);
  if (chars > LIMITS.text) issues.push({ code: 'tooMuchText', params: { count: chars, max: LIMITS.text } });
  walk(list, (c, path) => {
    if (c.type === CT.TextDisplay && !String(c.content ?? '').trim()) issues.push({ code: 'emptyText', path });
    if (c.type === CT.Container && !asList(c.components).length) issues.push({ code: 'emptyContainer', path });
    if (c.type === CT.Section && !c.accessory) issues.push({ code: 'sectionAccessory', path });
    if (c.type === CT.Thumbnail && !safeUrl((c.media as Raw | undefined)?.url, LIMITS.url, opts.allowVariablesInUrls)) issues.push({ code: 'imageUrl', path });
    if (c.type === CT.MediaGallery && asList(c.items).some((i) => !safeUrl(isObj(i.media) ? i.media.url : undefined, LIMITS.url, opts.allowVariablesInUrls)))
      issues.push({ code: 'imageUrl', path });
    if (c.type === CT.Button) {
      if (Number(c.style) === 5 && !safeUrl(c.url, LIMITS.url, opts.allowVariablesInUrls)) issues.push({ code: 'buttonUrl', path });
      if (!c.label && !c.emoji) issues.push({ code: 'buttonLabel', path });
    }
    if (c.type === CT.StringSelect && !asList(c.options).length) issues.push({ code: 'selectOptions', path });
  });
  if (opts.requiredActions?.length) {
    const ids = new Set(collectCustomIds(list));
    for (const id of opts.requiredActions) if (!ids.has(id)) issues.push({ code: 'missingAction', params: { id } });
  }
  return issues;
}

// ---------- variáveis e envio ----------

/** Troca {nome} por valores em todos os textos, links e IDs da mensagem. */
export function applyVariables<T>(value: T, vars: Record<string, string>): T {
  const replace = (s: string) => s.replace(/\{([\w.-]{1,40})\}/g, (m, k: string) => (k in vars ? vars[k] : m));
  const visit = (v: unknown): unknown => {
    if (typeof v === 'string') return replace(v);
    if (Array.isArray(v)) return v.map(visit);
    if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, visit(x)]));
    return v;
  };
  return visit(value) as T;
}

/** Corpo pronto para POST /channels/{id}/messages (ou webhook). */
export function toDiscordPayload(message: V2Message, opts: CleanOptions = {}) {
  return {
    flags: IS_COMPONENTS_V2,
    components: cleanComponents(message.components, opts),
    allowed_mentions: { parse: [] as string[] },
  };
}

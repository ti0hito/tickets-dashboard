// Prévia fiel ao cliente do Discord (tema escuro). Clicar num bloco seleciona ele no editor.
import { ChevronDown, ExternalLink } from 'lucide-react';
import { useContext, useState, type ReactNode } from 'react';
import { CT } from '../core/constants';
import { asList, emojiUrl, intToHex, safeUrl } from '../core/message';
import type { Component, Mentions, V2Message } from '../core/types';
import { BuilderContext, cx } from './context';

// ---------- markdown do Discord ----------

function Timestamp({ unix, style, locale }: { unix: number; style?: string; locale: string }) {
  const [now] = useState(Date.now);
  const d = new Date(unix * 1000);
  let text: string;
  if (style === 'R') {
    const diff = Math.round((d.getTime() - now) / 1000);
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const abs = Math.abs(diff);
    text = abs < 60 ? rtf.format(diff, 'second') : abs < 3600 ? rtf.format(Math.round(diff / 60), 'minute') : abs < 86400 ? rtf.format(Math.round(diff / 3600), 'hour') : rtf.format(Math.round(diff / 86400), 'day');
  } else if (style === 't') text = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  else if (style === 'T') text = d.toLocaleTimeString(locale);
  else if (style === 'd') text = d.toLocaleDateString(locale);
  else if (style === 'D') text = d.toLocaleDateString(locale, { dateStyle: 'long' });
  else if (style === 'F') text = d.toLocaleString(locale, { dateStyle: 'full', timeStyle: 'short' });
  else text = d.toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short' });
  return <span className="dcb-d-chip">{text}</span>;
}

function Spoiler({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      onClick={(e) => {
        e.stopPropagation();
        setOpen(true);
      }}
      className={cx('dcb-d-spoiler', open && 'dcb-d-spoiler--open')}
    >
      {children}
    </span>
  );
}

function Mention({ token, mentions }: { token: string; mentions?: Mentions }) {
  const id = /\d+/.exec(token)?.[0] ?? '';
  let label: string;
  let color: string | undefined;
  if (token.startsWith('<#')) label = `# ${mentions?.channels?.[id] ?? 'canal'}`;
  else if (token.startsWith('<@&')) {
    const r = mentions?.roles?.[id];
    label = `@${r?.name ?? 'cargo'}`;
    color = r?.color && r.color !== '#000000' ? r.color : undefined;
  } else label = '@usuário';
  return (
    <span className="dcb-d-mention" style={color ? { color, backgroundColor: `${color}26` } : undefined}>
      {label}
    </span>
  );
}

const INLINE =
  /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\|\|[^|]+\|\||\*[^*\n]+\*|_[^_\n]+_|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|<(?:@[&!]?|#)\d+>|<a?:\w+:\d+>|<t:-?\d+(?::[tTdDfFR])?>|@everyone|@here|\{[\w.-]{1,40}\}|https?:\/\/[^\s<]+[^\s<.,:;"')\]])/g;

function inline(text: string, keyBase: string, ctx: { mentions?: Mentions; locale: string }): ReactNode[] {
  const out: ReactNode[] = [];
  const re = new RegExp(INLINE.source, 'g');
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${keyBase}-${i++}`;
    const sub = (s: string) => inline(s, k, ctx);
    if (tok.startsWith('***')) out.push(<strong key={k}><em>{sub(tok.slice(3, -3))}</em></strong>);
    else if (tok.startsWith('**')) out.push(<strong key={k}>{sub(tok.slice(2, -2))}</strong>);
    else if (tok.startsWith('__')) out.push(<u key={k}>{sub(tok.slice(2, -2))}</u>);
    else if (tok.startsWith('~~')) out.push(<s key={k}>{sub(tok.slice(2, -2))}</s>);
    else if (tok.startsWith('||')) out.push(<Spoiler key={k}>{sub(tok.slice(2, -2))}</Spoiler>);
    else if (tok.startsWith('`')) out.push(<code key={k} className="dcb-d-code">{tok.slice(1, -1)}</code>);
    else if (tok.startsWith('{')) out.push(<span key={k} className="dcb-d-var">{tok}</span>);
    else if (tok.startsWith('[')) {
      const [, label, raw] = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok)!;
      const href = safeUrl(raw, 512, true);
      out.push(href ? <a key={k} className="dcb-d-link" href={/^https?:/.test(href) ? href : undefined} target="_blank" rel="noopener noreferrer nofollow">{sub(label)}</a> : <span key={k}>{label}</span>);
    } else if (tok.startsWith('http')) {
      const href = safeUrl(tok);
      out.push(href ? <a key={k} className="dcb-d-link" href={href} target="_blank" rel="noopener noreferrer nofollow">{tok}</a> : tok);
    } else if (tok.startsWith('<a:') || tok.startsWith('<:')) {
      const [, anim, name, id] = /^<(a)?:(\w+):(\d+)>$/.exec(tok)!;
      out.push(<img key={k} src={emojiUrl({ id, animated: Boolean(anim) })} alt={`:${name}:`} title={`:${name}:`} className="dcb-d-emoji" />);
    } else if (tok.startsWith('<t:')) {
      const [, unix, style] = /^<t:(-?\d+)(?::(\w))?>$/.exec(tok)!;
      out.push(<Timestamp key={k} unix={Number(unix)} style={style} locale={ctx.locale} />);
    } else if (tok === '@everyone' || tok === '@here') out.push(<span key={k} className="dcb-d-mention">{tok}</span>);
    else if (tok.startsWith('<')) out.push(<Mention key={k} token={tok} mentions={ctx.mentions} />);
    else out.push(<em key={k}>{sub(tok.slice(1, -1))}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function DiscordMarkdown({ text, mentions, locale = 'pt-BR' }: { text: string; mentions?: Mentions; locale?: string }) {
  const ctx = { mentions, locale };
  const lines = text.split('\n');
  // ">>> " cita a linha e todas as seguintes.
  const multiQuote = lines.findIndex((l) => /^>>>\s/.test(l));
  if (multiQuote !== -1) {
    for (let i = multiQuote; i < lines.length; i++) lines[i] = `> ${i === multiQuote ? lines[i].replace(/^>>>\s/, '') : lines[i]}`;
  }
  const nodes: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const k = `l${i}`;
    if (line.startsWith('```')) {
      const body: string[] = [];
      while (++i < lines.length && !lines[i].startsWith('```')) body.push(lines[i]);
      nodes.push(<pre key={k} className="dcb-d-pre">{body.join('\n')}</pre>);
    } else if (/^###\s/.test(line)) nodes.push(<div key={k} className="dcb-d-h3">{inline(line.slice(4), k, ctx)}</div>);
    else if (/^##\s/.test(line)) nodes.push(<div key={k} className="dcb-d-h2">{inline(line.slice(3), k, ctx)}</div>);
    else if (/^#\s/.test(line)) nodes.push(<div key={k} className="dcb-d-h1">{inline(line.slice(2), k, ctx)}</div>);
    else if (/^-#\s/.test(line)) nodes.push(<div key={k} className="dcb-d-small">{inline(line.slice(3), k, ctx)}</div>);
    else if (/^\s*[-*]\s/.test(line)) {
      const depth = Math.min(3, Math.floor(/^\s*/.exec(line)![0].length / 2));
      nodes.push(
        <div key={k} className="dcb-d-li" style={{ paddingLeft: 8 + depth * 16 }}>
          <span className="dcb-d-muted">{depth ? '◦' : '•'}</span>
          <span>{inline(line.replace(/^\s*[-*]\s/, ''), k, ctx)}</span>
        </div>,
      );
    } else if (/^\s*\d+\.\s/.test(line))
      nodes.push(
        <div key={k} className="dcb-d-li" style={{ paddingLeft: 8 }}>
          <span className="dcb-d-muted">{/^\s*(\d+)\./.exec(line)![1]}.</span>
          <span>{inline(line.replace(/^\s*\d+\.\s/, ''), k, ctx)}</span>
        </div>,
      );
    else if (/^>\s?/.test(line)) nodes.push(<div key={k} className="dcb-d-quote">{inline(line.replace(/^>\s?/, ''), k, ctx)}</div>);
    else if (!line.trim()) nodes.push(<div key={k} className="dcb-d-blank" />);
    else nodes.push(<div key={k}>{inline(line, k, ctx)}</div>);
  }
  return <div className="dcb-d-md">{nodes}</div>;
}

// ---------- componentes ----------

const media = (v: unknown) => (v && typeof v === 'object' ? (v as { url?: string }).url : undefined);

function Img({ src: raw, className, spoiler }: { src?: unknown; className?: string; spoiler?: boolean }) {
  const { t } = useContext(BuilderContext);
  const [shown, setShown] = useState(false);
  const src = safeUrl(raw);
  if (!src) {
    return <div className={cx('dcb-d-img dcb-d-img--empty', className)}>{typeof raw === 'string' && raw.includes('{') ? raw : t('noImage')}</div>;
  }
  return (
    <div className={cx('dcb-d-img', className)}>
      <img src={src} alt="" referrerPolicy="no-referrer" loading="lazy" className={cx(spoiler && !shown && 'dcb-d-img--blur')} />
      {spoiler && !shown && (
        <button
          type="button"
          className="dcb-d-spoiler-tag"
          onClick={(e) => {
            e.stopPropagation();
            setShown(true);
          }}
        >
          SPOILER
        </button>
      )}
    </div>
  );
}

/** Envolve um bloco clicável (destaca o selecionado). */
function Pick({ path, children, className, inline: isInline }: { path?: string; children: ReactNode; className?: string; inline?: boolean }) {
  const { select, selected } = useContext(BuilderContext);
  if (path === undefined) return <>{children}</>;
  const Tag = isInline ? 'span' : 'div';
  return (
    <Tag
      data-path={path}
      onClick={(e) => {
        e.stopPropagation();
        select(path);
      }}
      className={cx('dcb-d-pick', selected === path && 'dcb-d-pick--selected', className)}
    >
      {children}
    </Tag>
  );
}

function EmojiView({ emoji }: { emoji: unknown }) {
  const url = emojiUrl(emoji);
  const name = (emoji as { name?: string } | undefined)?.name;
  if (url) return <img src={url} alt={name ?? ''} className="dcb-d-btn-emoji" />;
  return name ? <span>{name}</span> : null;
}

function Gallery({ items, path }: { items: Component[]; path?: string }) {
  const n = items.length;
  const cell = (it: Component, i: number) => <Img key={i} src={media(it.media)} spoiler={it.spoiler === true} className={cx('dcb-d-gallery__cell', n === 3 && i === 0 && 'dcb-d-gallery__cell--tall')} />;
  return (
    <Pick path={path} className="dcb-d-gallery-wrap">
      <div className={cx('dcb-d-gallery', `dcb-d-gallery--${Math.min(n, 5)}`)}>{items.map(cell)}</div>
    </Pick>
  );
}

function ComponentView({ c, path, ctx }: { c: Component; path?: string; ctx: { mentions?: Mentions; locale: string } }) {
  const { t } = useContext(BuilderContext);
  const child = (i: number) => (path === undefined ? undefined : `${path}.c.${i}`);
  switch (c.type) {
    case CT.Container:
      return (
        <Pick path={path} className="dcb-d-container-wrap">
          <div className={cx('dcb-d-container', c.spoiler === true && 'dcb-d-container--spoiler')} style={typeof c.accent_color === 'number' ? { borderLeftColor: intToHex(c.accent_color) } : undefined} data-accent={typeof c.accent_color === 'number' || undefined}>
            {asList(c.components).map((x, i) => (
              <ComponentView key={i} c={x} path={child(i)} ctx={ctx} />
            ))}
          </div>
        </Pick>
      );
    case CT.TextDisplay:
      return (
        <Pick path={path}>
          <DiscordMarkdown text={String(c.content ?? '')} {...ctx} />
        </Pick>
      );
    case CT.Separator:
      return (
        <Pick path={path}>
          {c.divider === false ? <div className={c.spacing === 2 ? 'dcb-d-space--lg' : 'dcb-d-space'} /> : <hr className={cx('dcb-d-hr', c.spacing === 2 && 'dcb-d-hr--lg')} />}
        </Pick>
      );
    case CT.Section: {
      const acc = c.accessory as Component | undefined;
      return (
        <Pick path={path}>
          <div className="dcb-d-section">
            <div className="dcb-d-section__texts">
              {asList(c.components).map((x, i) => (
                <ComponentView key={i} c={x} path={child(i)} ctx={ctx} />
              ))}
            </div>
            {acc && <ComponentView c={acc} path={path === undefined ? undefined : `${path}.a`} ctx={ctx} />}
          </div>
        </Pick>
      );
    }
    case CT.Thumbnail:
      return (
        <Pick path={path} className="dcb-d-thumb-wrap">
          <Img src={media(c.media)} spoiler={c.spoiler === true} className="dcb-d-thumb" />
        </Pick>
      );
    case CT.MediaGallery:
      return <Gallery items={asList(c.items)} path={path} />;
    case CT.ActionRow:
      return (
        <Pick path={path}>
          <div className="dcb-d-row">
            {asList(c.components).map((x, i) => (
              <ComponentView key={i} c={x} path={child(i)} ctx={ctx} />
            ))}
          </div>
        </Pick>
      );
    case CT.Button: {
      const style = Number(c.style);
      return (
        <Pick path={path} inline>
          <span className={cx('dcb-d-btn', `dcb-d-btn--${[1, 2, 3, 4, 5].includes(style) ? style : 2}`, c.disabled === true && 'dcb-d-btn--disabled')}>
            {Boolean(c.emoji) && <EmojiView emoji={c.emoji} />}
            {String(c.label ?? '')}
            {style === 5 && <ExternalLink className="dcb-d-btn-ext" aria-hidden />}
          </span>
        </Pick>
      );
    }
    case CT.StringSelect:
    case CT.UserSelect:
    case CT.RoleSelect:
    case CT.MentionableSelect:
    case CT.ChannelSelect:
      return (
        <Pick path={path} className="dcb-d-select-wrap">
          <div className={cx('dcb-d-select', c.disabled === true && 'dcb-d-btn--disabled')}>
            <span>{String(c.placeholder ?? t('selectPlaceholderDefault'))}</span>
            <ChevronDown aria-hidden />
          </div>
        </Pick>
      );
    default:
      return <div className="dcb-d-muted">[{c.type}]</div>;
  }
}

/** Corpo da mensagem. Com `selectable`, cada bloco recebe um caminho clicável ("0.c.2"). */
export function MessageBody({ message, selectable = false, mentions, locale = 'pt-BR' }: { message: V2Message; selectable?: boolean; mentions?: Mentions; locale?: string }) {
  const ctx = { mentions, locale };
  return (
    <div className="dcb-d-body">
      {message.components.map((c, i) => (
        <ComponentView key={i} c={c} path={selectable ? String(i) : undefined} ctx={ctx} />
      ))}
    </div>
  );
}

/** Cabeçalho de mensagem do Discord (avatar, nome, tag APP, horário). */
export function MessageFrame({ name, avatar, app = true, time, children }: { name: string; avatar?: string | null; app?: boolean; time?: string; children: ReactNode }) {
  const { t, locale } = useContext(BuilderContext);
  const [now] = useState(() => new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }));
  return (
    <div className="dcb-d-message">
      {safeUrl(avatar) ? <img src={safeUrl(avatar)} alt="" referrerPolicy="no-referrer" className="dcb-d-avatar" /> : <div className="dcb-d-avatar dcb-d-avatar--empty">{name.charAt(0)}</div>}
      <div className="dcb-d-message__main">
        <div className="dcb-d-message__head">
          <span className="dcb-d-name">{name}</span>
          {app && <span className="dcb-d-app">APP</span>}
          <span className="dcb-d-time">{time ?? t('today', { time: now })}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export interface MessagePreviewProps {
  message: V2Message;
  botName?: string;
  botAvatar?: string | null;
  mentions?: Mentions;
  locale?: string;
  className?: string;
}

/** Prévia independente (sem editor), útil para mostrar uma mensagem salva em qualquer lugar. */
export function MessagePreview({ message, botName = 'Bot', botAvatar, mentions, locale = 'pt-BR', className }: MessagePreviewProps) {
  return (
    <div className={cx('dcb dcb-preview', className)} data-dcb>
      <MessageFrame name={botName} avatar={botAvatar}>
        <MessageBody message={message} mentions={mentions} locale={locale} />
      </MessageFrame>
    </div>
  );
}

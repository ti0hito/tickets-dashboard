// Campos compostos: texto com barra de markdown e variáveis, emoji e cor (número da API).
import {
  Bold,
  Braces,
  Code,
  EyeOff,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Strikethrough,
  Type,
  Underline,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Button as AriaButton, Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { colorToInt, emojiText, intToHex, parseEmoji, type Emoji } from '../core/message';
import { ColorPicker } from './ColorPicker';
import { cx, useBuilder } from './context';
import type { LabelKey } from './i18n';
import { Field, TextInput } from './ui';

type Wrap = { before: string; after?: string; line?: boolean; placeholder?: string };

const TOOLS: { icon: typeof Bold; label: LabelKey; wrap: Wrap }[] = [
  { icon: Bold, label: 'md.bold', wrap: { before: '**', after: '**', placeholder: 'negrito' } },
  { icon: Italic, label: 'md.italic', wrap: { before: '*', after: '*', placeholder: 'itálico' } },
  { icon: Underline, label: 'md.underline', wrap: { before: '__', after: '__', placeholder: 'sublinhado' } },
  { icon: Strikethrough, label: 'md.strike', wrap: { before: '~~', after: '~~', placeholder: 'riscado' } },
  { icon: EyeOff, label: 'md.spoiler', wrap: { before: '||', after: '||', placeholder: 'spoiler' } },
  { icon: Code, label: 'md.code', wrap: { before: '`', after: '`', placeholder: 'código' } },
  { icon: Heading1, label: 'md.h1', wrap: { before: '# ', line: true } },
  { icon: Heading2, label: 'md.h2', wrap: { before: '## ', line: true } },
  { icon: Heading3, label: 'md.h3', wrap: { before: '### ', line: true } },
  { icon: Type, label: 'md.small', wrap: { before: '-# ', line: true } },
  { icon: List, label: 'md.list', wrap: { before: '- ', line: true } },
  { icon: ListOrdered, label: 'md.olist', wrap: { before: '1. ', line: true } },
  { icon: Quote, label: 'md.quote', wrap: { before: '> ', line: true } },
  { icon: Link2, label: 'md.link', wrap: { before: '[', after: '](https://)', placeholder: 'texto' } },
];

/** Textarea com barra de formatação do Discord (aplica na seleção ou nas linhas) e inserção de variáveis. */
export function MarkdownField({ label, value, onChange, max, rows = 4, onRemove }: { label?: string; value: string; onChange: (v: string) => void; max: number; rows?: number; onRemove?: () => void }) {
  const { t, variables } = useBuilder();
  const ref = useRef<HTMLTextAreaElement>(null);

  function setAndSelect(next: string, start: number, end: number) {
    onChange(next.slice(0, max));
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(start, end);
    });
  }

  function apply(w: Wrap) {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    if (w.line) {
      const lineStart = value.lastIndexOf('\n', s - 1) + 1;
      const lineEnd = value.indexOf('\n', e) === -1 ? value.length : value.indexOf('\n', e);
      const lines = value.slice(lineStart, lineEnd).split('\n');
      const allHave = lines.every((l) => l.startsWith(w.before));
      const changed = lines
        .map((l, i) => (allHave ? l.slice(w.before.length) : (w.before === '1. ' ? `${i + 1}. ` : w.before) + l.replace(/^(#{1,3} |-# |- |> |\d+\. )/, '')))
        .join('\n');
      setAndSelect(value.slice(0, lineStart) + changed + value.slice(lineEnd), lineStart, lineStart + changed.length);
    } else {
      const inner = value.slice(s, e) || w.placeholder || '';
      const start = s + w.before.length;
      setAndSelect(value.slice(0, s) + w.before + inner + (w.after ?? '') + value.slice(e), start, start + inner.length);
    }
  }

  function insert(text: string) {
    const el = ref.current;
    const s = el?.selectionStart ?? value.length;
    const e = el?.selectionEnd ?? value.length;
    setAndSelect(value.slice(0, s) + text + value.slice(e), s + text.length, s + text.length);
  }

  return (
    <div className="dcb-field">
      {(label || onRemove) && (
        <div className="dcb-field__head">
          {label && <span className="dcb-label">{label}</span>}
          {onRemove && (
            <button type="button" className="dcb-icon-btn dcb-icon-btn--danger" onClick={onRemove} aria-label={t('remove')} title={t('remove')}>
              <X />
            </button>
          )}
        </div>
      )}
      <div className="dcb-md">
        <div className="dcb-md__toolbar">
          {TOOLS.map((tool) => (
            <button
              key={tool.label}
              type="button"
              className="dcb-md__tool"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => apply(tool.wrap)}
              aria-label={t(tool.label)}
              title={t(tool.label)}
            >
              <tool.icon />
            </button>
          ))}
          {variables.length > 0 && <VariableMenu onInsert={insert} />}
        </div>
        <textarea
          ref={ref}
          className="dcb-md__textarea"
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, max))}
          rows={rows}
          placeholder={t('markdownPlaceholder')}
        />
        <div className={cx('dcb-md__count', value.length > max * 0.9 && 'dcb-md__count--warn')}>
          {value.length}/{max}
        </div>
      </div>
    </div>
  );
}

function VariableMenu({ onInsert }: { onInsert: (text: string) => void }) {
  const { t, variables } = useBuilder();
  return (
    <MenuTrigger>
      <AriaButton className="dcb-md__tool dcb-md__tool--vars" aria-label={t('insertVariable')}>
        <Braces /> <span>{t('variables')}</span>
      </AriaButton>
      <Popover className="dcb-popover" placement="bottom end">
        <Menu className="dcb-menu" onAction={(key) => onInsert(`{${String(key)}}`)}>
          {variables.map((v) => (
            <MenuItem key={v.name} id={v.name} textValue={v.name} className="dcb-menu__item">
              <code className="dcb-code">{`{${v.name}}`}</code>
              {v.description && <span className="dcb-menu__desc">{v.description}</span>}
            </MenuItem>
          ))}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}

export function EmojiField({ value, onChange }: { value: unknown; onChange: (v: Emoji | undefined) => void }) {
  const { t } = useBuilder();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Field label={t('emoji')} hint={t('emojiHint')}>
      <TextInput
        value={draft ?? emojiText(value)}
        onChange={setDraft}
        onBlur={() => {
          if (draft !== null) onChange(parseEmoji(draft));
          setDraft(null);
        }}
        placeholder="😀"
        ariaLabel={t('emoji')}
      />
    </Field>
  );
}

/** Cor como número (formato da API). */
export function ColorField({ label, value, onChange }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void }) {
  const { locale, labels } = useBuilder();
  return (
    <Field label={label}>
      <ColorPicker value={intToHex(value)} onChange={(hex) => onChange(colorToInt(hex))} allowNone label={label} locale={locale} labels={labels} />
    </Field>
  );
}

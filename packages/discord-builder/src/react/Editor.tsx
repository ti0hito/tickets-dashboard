// Editor de blocos: lista arrastável de componentes, cartões recolhíveis e campos por tipo.
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  ChevronRight,
  Copy,
  GripVertical,
  Image as ImageIcon,
  LayoutPanelLeft,
  ListPlus,
  Minus,
  MousePointerClick,
  Plus,
  SquareMenu,
  Trash2,
  Type,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button as AriaButton, Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { CT, IN_CONTAINER, LIMITS, SELECT_TYPES } from '../core/constants';
import { asList, createComponent, newCustomId } from '../core/message';
import type { BuilderAction, Component } from '../core/types';
import { cx, useBuilder } from './context';
import { ColorField, EmojiField, MarkdownField } from './fields';
import type { LabelKey } from './i18n';
import { Button, Field, IconButton, Segmented, SelectField, SwitchField, TextField, TextInput, UrlField } from './ui';

const ICONS: Record<number, typeof Box> = {
  [CT.Container]: Box,
  [CT.TextDisplay]: Type,
  [CT.Section]: LayoutPanelLeft,
  [CT.MediaGallery]: ImageIcon,
  [CT.Separator]: Minus,
  [CT.ActionRow]: MousePointerClick,
  [CT.Button]: MousePointerClick,
};

const move = <T,>(arr: T[], from: number, to: number) => {
  const next = [...arr];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const plain = (s: unknown) => String(s ?? '').replace(/[#*_~`>|-]/g, '').trim().split('\n')[0];

/** Remove do objeto as chaves que ficaram vazias (o JSON final sai limpo). */
function patchOf<T extends Record<string, unknown>>(base: T, patch: Record<string, unknown>): T {
  const next: Record<string, unknown> = { ...base, ...patch };
  for (const [k, v] of Object.entries(patch)) if (v === undefined || v === false || v === '') delete next[k];
  return next as T;
}

// ---------- lista de blocos ----------

export function ComponentList({ items, onChange, allowed, path, emptyText }: { items: Component[]; onChange: (items: Component[]) => void; allowed: number[]; path: string; emptyText: string }) {
  const { t, select, defaultAccent } = useBuilder();
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const childPath = (i: number) => (path ? `${path}.c.${i}` : String(i));

  const add = (type: number) => {
    onChange([...items, createComponent(type, defaultAccent)]);
    select(childPath(items.length));
  };

  return (
    <div className="dcb-list">
      {items.length === 0 && <p className="dcb-empty">{emptyText}</p>}
      {items.map((c, i) => (
        <div
          key={i}
          onDragOver={(e) => {
            if (drag === null) return;
            e.preventDefault();
            e.stopPropagation();
            setOver(i);
          }}
          onDrop={(e) => {
            e.stopPropagation();
            if (drag !== null && drag !== i) onChange(move(items, drag, i));
            setDrag(null);
            setOver(null);
          }}
          className={cx(over === i && drag !== null && drag !== i && 'dcb-drop-target')}
        >
          <ComponentCard
            c={c}
            path={childPath(i)}
            onChange={(next) => onChange(items.map((x, j) => (j === i ? next : x)))}
            onRemove={() => onChange(items.filter((_, j) => j !== i))}
            onDuplicate={() => onChange([...items.slice(0, i + 1), clone(c), ...items.slice(i + 1)])}
            onMove={(d) => onChange(move(items, i, i + d))}
            first={i === 0}
            last={i === items.length - 1}
            onDragStart={() => setDrag(i)}
            onDragEnd={() => {
              setDrag(null);
              setOver(null);
            }}
          />
        </div>
      ))}
      <AddMenu allowed={allowed} onAdd={add} label={path ? t('addInside') : t('addBlock')} />
    </div>
  );
}

function AddMenu({ allowed, onAdd, label }: { allowed: number[]; onAdd: (type: number) => void; label: string }) {
  const { t } = useBuilder();
  return (
    <MenuTrigger>
      <AriaButton className="dcb-btn dcb-btn--outline dcb-btn--block dcb-btn--dashed">
        <Plus className="dcb-icon" /> {label}
      </AriaButton>
      <Popover className="dcb-popover" placement="bottom start">
        <Menu className="dcb-menu" aria-label={t('blockType')} onAction={(k) => onAdd(Number(k))}>
          {allowed.map((type) => {
            const Icon = ICONS[type] ?? Box;
            return (
              <MenuItem key={type} id={type} textValue={t(`type.${type}` as LabelKey)} className="dcb-menu__item dcb-menu__item--rich">
                <Icon className="dcb-icon dcb-menu__icon" />
                <span>
                  <span className="dcb-menu__title">{t(`type.${type}` as LabelKey)}</span>
                  <span className="dcb-menu__desc">{t(`hint.${type}` as LabelKey)}</span>
                </span>
              </MenuItem>
            );
          })}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}

// ---------- cartão de um bloco ----------

function summary(c: Component, t: ReturnType<typeof useBuilder>['t']): string {
  switch (c.type) {
    case CT.TextDisplay:
      return plain(c.content).slice(0, 60);
    case CT.Container:
      return `${asList(c.components).length} ${t('blocks').toLowerCase()}`;
    case CT.Section:
      return plain(asList(c.components)[0]?.content).slice(0, 50);
    case CT.MediaGallery:
      return `${asList(c.items).length}`;
    case CT.ActionRow: {
      const kids = asList(c.components);
      return SELECT_TYPES.includes(kids[0]?.type) ? t('selectMenu') : `${kids.length} ${t('buttons').toLowerCase()}`;
    }
    default:
      return '';
  }
}

function ComponentCard({
  c,
  path,
  onChange,
  onRemove,
  onDuplicate,
  onMove,
  first,
  last,
  onDragStart,
  onDragEnd,
}: {
  c: Component;
  path: string;
  onChange: (c: Component) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onMove: (d: -1 | 1) => void;
  first: boolean;
  last: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const { t, selected, select } = useBuilder();
  const [collapsed, setCollapsed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isSelected = selected === path;
  // Algo dentro deste bloco foi clicado na prévia: abre o cartão.
  const open = !collapsed || Boolean(selected && (selected === path || selected.startsWith(`${path}.`)));
  const Icon = ICONS[c.type] ?? Box;

  useEffect(() => {
    if (isSelected) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [isSelected]);

  return (
    <div
      ref={ref}
      className={cx('dcb-card', isSelected && 'dcb-card--selected', c.type === CT.Container && 'dcb-card--container')}
      style={c.type === CT.Container && typeof c.accent_color === 'number' ? { borderLeftColor: `#${c.accent_color.toString(16).padStart(6, '0')}` } : undefined}
    >
      <div className="dcb-card__head" onClick={() => select(path)}>
        <span
          draggable
          onDragStart={(e) => {
            e.stopPropagation();
            e.dataTransfer.effectAllowed = 'move';
            onDragStart();
          }}
          onDragEnd={onDragEnd}
          className="dcb-card__grip"
          title={t('dragToReorder')}
        >
          <GripVertical />
        </span>
        <button
          type="button"
          className="dcb-card__title"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setCollapsed(open);
            if (open && selected?.startsWith(path)) select(null);
          }}
        >
          <ChevronRight className={cx('dcb-card__chevron', open && 'dcb-card__chevron--open')} />
          <Icon className="dcb-card__icon" />
          <span className="dcb-card__name">{t(`type.${c.type}` as LabelKey)}</span>
          <span className="dcb-card__summary">{summary(c, t)}</span>
        </button>
        <IconButton label={t('moveUp')} disabled={first} onClick={() => onMove(-1)}>
          <ArrowUp />
        </IconButton>
        <IconButton label={t('moveDown')} disabled={last} onClick={() => onMove(1)}>
          <ArrowDown />
        </IconButton>
        <IconButton label={t('duplicate')} onClick={onDuplicate}>
          <Copy />
        </IconButton>
        <IconButton label={t('remove')} onClick={onRemove} danger>
          <Trash2 />
        </IconButton>
      </div>
      {open && (
        <div className="dcb-card__body">
          <ComponentFields c={c} path={path} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

// ---------- campos por tipo ----------

function ComponentFields({ c, path, onChange }: { c: Component; path: string; onChange: (c: Component) => void }) {
  const { t } = useBuilder();
  const set = (patch: Record<string, unknown>) => onChange(patchOf(c, patch));

  switch (c.type) {
    case CT.Container:
      return (
        <>
          <ColorField label={t('accentColor')} value={c.accent_color as number | undefined} onChange={(v) => set({ accent_color: v })} />
          <SwitchField label={t('spoiler')} checked={c.spoiler === true} onChange={(v) => set({ spoiler: v })} />
          <ComponentList items={asList(c.components)} onChange={(components) => onChange({ ...c, components })} allowed={IN_CONTAINER} path={path} emptyText={t('emptyContainer')} />
        </>
      );
    case CT.TextDisplay:
      return <MarkdownField value={String(c.content ?? '')} onChange={(content) => onChange({ ...c, content })} max={LIMITS.text} />;
    case CT.Section:
      return <SectionFields c={c} path={path} onChange={onChange} />;
    case CT.MediaGallery:
      return <GalleryFields c={c} onChange={onChange} />;
    case CT.Separator:
      return (
        <div className="dcb-grid dcb-grid--2">
          <SwitchField label={t('showDivider')} checked={c.divider !== false} onChange={(v) => onChange({ ...c, divider: v })} />
          <SelectField
            label={t('spacing')}
            value={String(c.spacing ?? 1)}
            onChange={(v) => onChange({ ...c, spacing: Number(v) })}
            options={[
              { value: '1', label: t('spacingSmall') },
              { value: '2', label: t('spacingLarge') },
            ]}
          />
        </div>
      );
    case CT.ActionRow:
      return <ActionRowFields c={c} path={path} onChange={onChange} />;
    default:
      return null;
  }
}

function MediaFields({ value, onChange }: { value: Component | Record<string, unknown>; onChange: (v: Component) => void }) {
  const { t } = useBuilder();
  const url = (value.media as { url?: string } | undefined)?.url;
  const upd = (patch: Record<string, unknown>) => onChange(patchOf(value as Component, patch));
  return (
    <div className="dcb-media">
      {url?.startsWith('http') ? <img src={url} alt="" referrerPolicy="no-referrer" className="dcb-media__thumb" /> : <div className="dcb-media__thumb dcb-media__thumb--empty" />}
      <div className="dcb-media__fields">
        <UrlField label={t('imageUrl')} value={url} onChange={(u) => upd({ media: { url: u } })} />
        <TextField label={t('imageAlt')} value={value.description as string | undefined} onChange={(d) => upd({ description: d })} max={1024} />
        <SwitchField label={t('spoiler')} checked={value.spoiler === true} onChange={(v) => upd({ spoiler: v })} />
      </div>
    </div>
  );
}

function GalleryFields({ c, onChange }: { c: Component; onChange: (c: Component) => void }) {
  const { t } = useBuilder();
  const items = asList(c.items);
  const setItems = (next: Component[]) => onChange({ ...c, items: next });
  return (
    <div className="dcb-list">
      {items.map((it, i) => (
        <div key={i} className="dcb-sub">
          <div className="dcb-sub__head">
            {t('imageN', { n: i + 1 })}
            <span className="dcb-sub__tools">
              <IconButton label={t('moveUp')} disabled={i === 0} onClick={() => setItems(move(items, i, i - 1))}>
                <ArrowUp />
              </IconButton>
              <IconButton label={t('moveDown')} disabled={i === items.length - 1} onClick={() => setItems(move(items, i, i + 1))}>
                <ArrowDown />
              </IconButton>
              <IconButton label={t('remove')} danger disabled={items.length === 1} onClick={() => setItems(items.filter((_, j) => j !== i))}>
                <Trash2 />
              </IconButton>
            </span>
          </div>
          <MediaFields value={it} onChange={(next) => setItems(items.map((x, j) => (j === i ? next : x)))} />
        </div>
      ))}
      {items.length < LIMITS.galleryItems && (
        <Button block dashed onClick={() => setItems([...items, { media: { url: '' } } as unknown as Component])}>
          <Plus className="dcb-icon" /> {t('addImage', { count: items.length, max: LIMITS.galleryItems })}
        </Button>
      )}
    </div>
  );
}

function SectionFields({ c, path, onChange }: { c: Component; path: string; onChange: (c: Component) => void }) {
  const { t, selected, select } = useBuilder();
  const texts = asList(c.components);
  const acc = c.accessory as Component | undefined;
  return (
    <>
      {texts.map((x, i) => (
        <div key={i} className={cx('dcb-pickable', selected === `${path}.c.${i}` && 'dcb-pickable--selected')} onClick={() => select(`${path}.c.${i}`)}>
          <MarkdownField
            label={t('textN', { n: i + 1 })}
            value={String(x.content ?? '')}
            onChange={(content) => onChange({ ...c, components: texts.map((y, j) => (j === i ? { ...y, content } : y)) })}
            max={LIMITS.text}
            rows={3}
            onRemove={texts.length > 1 ? () => onChange({ ...c, components: texts.filter((_, j) => j !== i) }) : undefined}
          />
        </div>
      ))}
      {texts.length < LIMITS.sectionTexts && (
        <Button variant="ghost" onClick={() => onChange({ ...c, components: [...texts, { type: CT.TextDisplay, content: '...' }] })}>
          <ListPlus className="dcb-icon" /> {t('addText', { count: texts.length, max: LIMITS.sectionTexts })}
        </Button>
      )}
      <div className={cx('dcb-sub', selected === `${path}.a` && 'dcb-sub--selected')} onClick={() => select(`${path}.a`)}>
        <div className="dcb-sub__head">
          {t('besides')}
          <Segmented
            value={acc?.type ?? 0}
            onChange={(type) => onChange({ ...c, accessory: createComponent(type) })}
            options={[
              { value: CT.Thumbnail as number, label: t('thumbnail') },
              { value: CT.Button as number, label: t('button') },
            ]}
          />
        </div>
        {acc?.type === CT.Thumbnail && <MediaFields value={acc} onChange={(next) => onChange({ ...c, accessory: { ...next, type: CT.Thumbnail } })} />}
        {acc?.type === CT.Button && <ButtonFields c={acc} onChange={(next) => onChange({ ...c, accessory: next })} />}
        {!acc && <p className="dcb-hint dcb-hint--warn">{t('sectionNeedsAccessory')}</p>}
      </div>
    </>
  );
}

// ---------- botões, menus e ações ----------

const CUSTOM = '__custom__';
const usableOn = (a: BuilderAction, on: 'button' | 'select') => (a.on ?? 'button') === on || a.on === 'both';

/** Escolhe uma ação do sistema (ou deixa digitar um custom_id). */
function ActionPicker({ value, onChange, on }: { value: string | undefined; onChange: (id: string) => void; on: 'button' | 'select' }) {
  const { t, actions } = useBuilder();
  const options = actions.filter((a) => usableOn(a, on));
  const current = options.find((a) => a.id === value);
  const [custom, setCustom] = useState(!current && Boolean(value) && options.length > 0);

  if (!options.length) {
    return <TextField label={t('customId')} value={value} onChange={onChange} max={LIMITS.customId} hint={t('customIdHint')} />;
  }
  return (
    <>
      <SelectField
        label={t('action')}
        value={custom || !current ? CUSTOM : current.id}
        onChange={(v) => {
          if (v === CUSTOM) {
            setCustom(true);
            if (current) onChange(newCustomId(on === 'select' ? 'menu' : 'btn'));
          } else {
            setCustom(false);
            onChange(v);
          }
        }}
        options={[
          ...options.map((a) => ({
            value: a.id,
            text: a.label,
            label: (
              <span className="dcb-action-opt">
                <Zap className="dcb-icon" /> {a.label}
              </span>
            ),
            description: a.description,
          })),
          { value: CUSTOM, label: t('customAction'), text: t('customAction') },
        ]}
      />
      {(custom || !current) && <TextField label={t('customId')} value={value} onChange={onChange} max={LIMITS.customId} hint={t('customIdHint')} />}
    </>
  );
}

export function ButtonFields({ c, onChange }: { c: Component; onChange: (c: Component) => void }) {
  const { t, actions } = useBuilder();
  const style = Number(c.style ?? 2);
  const setStyle = (v: number) => {
    const next: Component = { ...c, style: v };
    if (v === 5) {
      delete next.custom_id;
      next.url = typeof c.url === 'string' ? c.url : 'https://';
    } else {
      delete next.url;
      const firstAction = actions.find((a) => usableOn(a, 'button'));
      next.custom_id = typeof c.custom_id === 'string' ? c.custom_id : (firstAction?.id ?? newCustomId('btn'));
    }
    onChange(next);
  };
  const set = (k: string, v: unknown) => onChange(patchOf(c, { [k]: v }));
  return (
    <div className="dcb-grid dcb-grid--2">
      <SelectField
        label={t('style')}
        value={String(style)}
        onChange={(v) => setStyle(Number(v))}
        options={[1, 2, 3, 4, 5].map((s) => ({
          value: String(s),
          text: t(`style.${s}` as LabelKey),
          label: (
            <span className="dcb-style-opt">
              <span className={`dcb-style-dot dcb-style-dot--${s}`} /> {t(`style.${s}` as LabelKey)}
            </span>
          ),
        }))}
      />
      <TextField label={t('buttonLabel')} value={c.label as string | undefined} onChange={(v) => set('label', v)} max={LIMITS.label} />
      <EmojiField value={c.emoji} onChange={(v) => set('emoji', v)} />
      {style === 5 ? <UrlField label={t('link')} value={c.url as string | undefined} onChange={(v) => set('url', v)} /> : <ActionPicker value={c.custom_id as string | undefined} onChange={(v) => set('custom_id', v)} on="button" />}
      <SwitchField label={t('disabled')} checked={c.disabled === true} onChange={(v) => set('disabled', v)} />
    </div>
  );
}

function SelectFields({ c, onChange }: { c: Component; onChange: (c: Component) => void }) {
  const { t } = useBuilder();
  const options = asList(c.options);
  const set = (k: string, v: unknown) => onChange(patchOf(c, { [k]: v }));
  const setOptions = (next: Component[]) => onChange({ ...c, options: next });
  const setOption = (i: number, patch: Record<string, unknown>) => setOptions(options.map((x, j) => (j === i ? patchOf(x, patch) : x)));
  return (
    <div className="dcb-list">
      <div className="dcb-grid dcb-grid--2">
        <SelectField
          label={t('menuType')}
          value={String(c.type)}
          onChange={(v) => onChange({ ...createComponent(Number(v)), custom_id: c.custom_id, ...(c.placeholder ? { placeholder: c.placeholder } : {}) })}
          options={SELECT_TYPES.map((type) => ({ value: String(type), label: t(`select.${type}` as LabelKey) }))}
        />
        <TextField label={t('placeholder')} value={c.placeholder as string | undefined} onChange={(v) => set('placeholder', v)} max={150} />
        <ActionPicker value={c.custom_id as string | undefined} onChange={(v) => set('custom_id', v)} on="select" />
        <div className="dcb-grid dcb-grid--2">
          <Field label={t('minValues')}>
            <TextInput value={c.min_values === undefined ? '' : String(c.min_values)} onChange={(v) => set('min_values', v === '' ? undefined : Math.max(0, Math.min(25, Number(v) || 0)))} ariaLabel={t('minValues')} />
          </Field>
          <Field label={t('maxValues')}>
            <TextInput value={c.max_values === undefined ? '' : String(c.max_values)} onChange={(v) => set('max_values', v === '' ? undefined : Math.max(1, Math.min(25, Number(v) || 1)))} ariaLabel={t('maxValues')} />
          </Field>
        </div>
      </div>
      <SwitchField label={t('disabled')} checked={c.disabled === true} onChange={(v) => set('disabled', v)} />
      {c.type === CT.StringSelect && (
        <div className="dcb-list">
          {options.map((o, i) => (
            <div key={i} className="dcb-sub">
              <div className="dcb-sub__head">
                {t('optionN', { n: i + 1 })}
                <span className="dcb-sub__tools">
                  <IconButton label={t('moveUp')} disabled={i === 0} onClick={() => setOptions(move(options, i, i - 1))}>
                    <ArrowUp />
                  </IconButton>
                  <IconButton label={t('moveDown')} disabled={i === options.length - 1} onClick={() => setOptions(move(options, i, i + 1))}>
                    <ArrowDown />
                  </IconButton>
                  <IconButton label={t('remove')} danger disabled={options.length === 1} onClick={() => setOptions(options.filter((_, j) => j !== i))}>
                    <Trash2 />
                  </IconButton>
                </span>
              </div>
              <div className="dcb-grid dcb-grid--2">
                <TextField label={t('optionLabel')} value={o.label as string | undefined} onChange={(v) => setOption(i, { label: v })} max={100} />
                <TextField label={t('optionValue')} value={o.value as string | undefined} onChange={(v) => setOption(i, { value: v })} max={100} />
                <TextField label={t('optionDescription')} value={o.description as string | undefined} onChange={(v) => setOption(i, { description: v })} max={100} />
                <EmojiField value={o.emoji} onChange={(e) => setOption(i, { emoji: e })} />
              </div>
              <SwitchField label={t('optionDefault')} checked={o.default === true} onChange={(v) => setOption(i, { default: v })} />
            </div>
          ))}
          {options.length < LIMITS.selectOptions && (
            <Button block dashed onClick={() => setOptions([...options, { label: `Opção ${options.length + 1}`, value: `opcao-${options.length + 1}` } as unknown as Component])}>
              <Plus className="dcb-icon" /> {t('addOption', { count: options.length, max: LIMITS.selectOptions })}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function ActionRowFields({ c, path, onChange }: { c: Component; path: string; onChange: (c: Component) => void }) {
  const { t, selected, select } = useBuilder();
  const kids = asList(c.components);
  const isSelect = SELECT_TYPES.includes(kids[0]?.type);
  return (
    <div className="dcb-list">
      <Segmented
        value={isSelect}
        onChange={(v) => onChange({ ...c, components: [createComponent(v ? CT.StringSelect : CT.Button)] })}
        options={[
          {
            value: false,
            label: (
              <>
                <MousePointerClick className="dcb-icon" /> {t('buttons')}
              </>
            ),
          },
          {
            value: true,
            label: (
              <>
                <SquareMenu className="dcb-icon" /> {t('selectMenu')}
              </>
            ),
          },
        ]}
      />
      {isSelect ? (
        <SelectFields c={kids[0]} onChange={(next) => onChange({ ...c, components: [next] })} />
      ) : (
        <>
          {kids.map((b, i) => (
            <div key={i} onClick={() => select(`${path}.c.${i}`)} className={cx('dcb-sub', selected === `${path}.c.${i}` && 'dcb-sub--selected')}>
              <div className="dcb-sub__head">
                {t('buttonN', { n: i + 1 })}
                <span className="dcb-sub__tools">
                  <IconButton label={t('moveLeft')} disabled={i === 0} onClick={() => onChange({ ...c, components: move(kids, i, i - 1) })}>
                    <ArrowLeft />
                  </IconButton>
                  <IconButton label={t('moveRight')} disabled={i === kids.length - 1} onClick={() => onChange({ ...c, components: move(kids, i, i + 1) })}>
                    <ArrowRight />
                  </IconButton>
                  <IconButton label={t('duplicate')} disabled={kids.length >= LIMITS.buttonsPerRow} onClick={() => onChange({ ...c, components: [...kids.slice(0, i + 1), clone(b), ...kids.slice(i + 1)] })}>
                    <Copy />
                  </IconButton>
                  <IconButton label={t('remove')} danger disabled={kids.length === 1} onClick={() => onChange({ ...c, components: kids.filter((_, j) => j !== i) })}>
                    <Trash2 />
                  </IconButton>
                </span>
              </div>
              <ButtonFields c={b} onChange={(next) => onChange({ ...c, components: kids.map((x, j) => (j === i ? next : x)) })} />
            </div>
          ))}
          {kids.length < LIMITS.buttonsPerRow && (
            <Button block dashed onClick={() => onChange({ ...c, components: [...kids, createComponent(CT.Button)] })}>
              <Plus className="dcb-icon" /> {t('addButton', { count: kids.length, max: LIMITS.buttonsPerRow })}
            </Button>
          )}
        </>
      )}
    </div>
  );
}

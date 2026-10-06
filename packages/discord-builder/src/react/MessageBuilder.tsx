// Componente principal: editor de blocos + JSON + prévia ao vivo, com desfazer/refazer e validação.
import { AlertTriangle, Blocks, Braces, Copy, Download, Eraser, Redo2, Undo2, Upload } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CT, IS_COMPONENTS_V2, LIMITS, SELECT_TYPES, TOP_LEVEL } from '../core/constants';
import { applyVariables, asList, countComponents, normalizeMessage, textLength, validateMessage, type ValidationIssue } from '../core/message';
import type { BuilderAction, BuilderVariable, Component, Mentions, V2Message } from '../core/types';
import { BuilderContext, cx, useBuilder, type BuilderContextValue } from './context';
import { ComponentList } from './Editor';
import { createTranslator, issueText, type Labels, type Locale } from './i18n';
import { MessageBody, MessageFrame } from './Preview';
import { Button, Segmented } from './ui';

export interface MessageBuilderProps {
  value: V2Message;
  onChange: (value: V2Message) => void;
  /** Ações que o seu bot responde (aparecem como opções no "ID" de botões e menus). */
  actions?: BuilderAction[];
  /** custom_ids que a mensagem precisa ter (vira aviso na validação). */
  requiredActions?: string[];
  /** Variáveis que você substitui antes de enviar ({nome}). */
  variables?: BuilderVariable[];
  /** Nomes de canais e cargos para a prévia. */
  mentions?: Mentions;
  /** Nome e avatar de quem envia, na prévia. */
  botName?: string;
  botAvatar?: string | null;
  locale?: Locale;
  labels?: Partial<Labels>;
  /** Cor inicial de containers novos. */
  defaultAccent?: number;
  /** Recebe a lista de problemas sempre que ela muda (para bloquear um botão "Enviar", por exemplo). */
  onValidate?: (issues: ValidationIssue[]) => void;
  /** "split" (editor e prévia lado a lado em telas largas) ou "stacked". */
  layout?: 'split' | 'stacked';
  className?: string;
  style?: CSSProperties;
}

type Tab = 'blocks' | 'json';

export function MessageBuilder({
  value,
  onChange,
  actions = [],
  requiredActions,
  variables = [],
  mentions,
  botName = 'Bot',
  botAvatar,
  locale = 'pt-BR',
  labels,
  defaultAccent = 0x5865f2,
  onValidate,
  layout = 'split',
  className,
  style,
}: MessageBuilderProps) {
  const t = useMemo(() => createTranslator(locale, labels), [locale, labels]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('blocks');
  const allowVariablesInUrls = variables.length > 0;

  // ---------- desfazer / refazer ----------
  const [past, setPast] = useState<V2Message[]>([]);
  const [future, setFuture] = useState<V2Message[]>([]);
  const lastPush = useRef(0);
  const current = useRef(value);
  current.current = value;

  /** Digitação seguida (menos de 1s entre mudanças) vira um passo só no desfazer. */
  const change = useCallback(
    (next: V2Message, checkpoint = false) => {
      const now = Date.now();
      if (checkpoint || now - lastPush.current > 1000) setPast((p) => [...p.slice(-79), current.current]);
      lastPush.current = checkpoint ? 0 : now;
      setFuture([]);
      onChange(next);
    },
    [onChange],
  );
  const undo = () => {
    const prev = past[past.length - 1];
    if (!prev) return;
    setFuture((f) => [current.current, ...f]);
    setPast(past.slice(0, -1));
    onChange(prev);
  };
  const redo = () => {
    const next = future[0];
    if (!next) return;
    setPast((p) => [...p, current.current]);
    setFuture(future.slice(1));
    onChange(next);
  };

  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement)?.closest('input, textarea')) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        el.querySelector<HTMLButtonElement>('[data-dcb-undo]')?.click();
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        e.preventDefault();
        el.querySelector<HTMLButtonElement>('[data-dcb-redo]')?.click();
      }
    };
    el.addEventListener('keydown', onKey);
    return () => el.removeEventListener('keydown', onKey);
  }, []);

  // ---------- validação ----------
  const issues = useMemo(() => validateMessage(value, { requiredActions, allowVariablesInUrls }), [value, requiredActions, allowVariablesInUrls]);
  const issuesKey = JSON.stringify(issues);
  const onValidateRef = useRef(onValidate);
  onValidateRef.current = onValidate;
  useEffect(() => {
    onValidateRef.current?.(JSON.parse(issuesKey));
  }, [issuesKey]);

  const actionLabel = (id: string) => actions.find((a) => a.id === id)?.label ?? id;
  const count = countComponents(value.components);
  const chars = textLength(value.components);
  const interactive = hasUnknownInteractive(value.components, actions);

  // Prévia com os valores de exemplo das variáveis.
  const previewMessage = useMemo(() => {
    const examples = Object.fromEntries(variables.filter((v) => v.example !== undefined).map((v) => [v.name, String(v.example)]));
    return Object.keys(examples).length ? applyVariables(value, examples) : value;
  }, [value, variables]);

  const ctx: BuilderContextValue = {
    t,
    locale,
    labels,
    actions,
    variables,
    mentions,
    selected,
    select: setSelected,
    allowVariablesInUrls,
    defaultAccent,
  };

  return (
    <BuilderContext.Provider value={ctx}>
      <div ref={root} className={cx('dcb dcb-builder', layout === 'split' && 'dcb-builder--split', className)} style={style} data-dcb>
        <div className="dcb-builder__layout">
          <div className="dcb-builder__editor">
            <div className="dcb-toolbar">
              <Segmented
                value={tab}
                onChange={setTab}
                options={[
                  {
                    value: 'blocks' as Tab,
                    label: (
                      <>
                        <Blocks className="dcb-icon" /> {t('blocks')}
                      </>
                    ),
                  },
                  {
                    value: 'json' as Tab,
                    label: (
                      <>
                        <Braces className="dcb-icon" /> {t('json')}
                      </>
                    ),
                  },
                ]}
              />
              <span className="dcb-toolbar__spacer" />
              <button type="button" data-dcb-undo className="dcb-icon-btn" onClick={undo} disabled={!past.length} title={`${t('undo')} (Ctrl+Z)`} aria-label={t('undo')}>
                <Undo2 />
              </button>
              <button type="button" data-dcb-redo className="dcb-icon-btn" onClick={redo} disabled={!future.length} title={`${t('redo')} (Ctrl+Y)`} aria-label={t('redo')}>
                <Redo2 />
              </button>
              <button
                type="button"
                className="dcb-icon-btn dcb-icon-btn--danger"
                disabled={!value.components.length}
                title={t('clear')}
                aria-label={t('clear')}
                onClick={() => {
                  if (window.confirm(t('clearConfirm'))) {
                    change({ components: [] }, true);
                    setSelected(null);
                  }
                }}
              >
                <Eraser />
              </button>
            </div>

            <div className="dcb-counters">
              <span className={cx(count > LIMITS.components && 'dcb-text-danger')}>{t('componentsCount', { count, max: LIMITS.components })}</span>
              <span>·</span>
              <span className={cx(chars > LIMITS.text && 'dcb-text-danger')}>{t('charsCount', { count: chars, max: LIMITS.text })}</span>
            </div>

            {tab === 'blocks' ? (
              <ComponentList items={value.components} onChange={(components) => change({ components })} allowed={TOP_LEVEL} path="" emptyText={t('emptyMessage')} />
            ) : (
              <JsonPanel
                value={value}
                allowVariablesInUrls={allowVariablesInUrls}
                onLoad={(m) => {
                  change(m, true);
                  setSelected(null);
                  setTab('blocks');
                }}
              />
            )}

            {issues.length > 0 && (
              <div className="dcb-issues" role="status">
                <div className="dcb-issues__title">
                  <AlertTriangle className="dcb-icon" /> {t('issuesTitle')}
                </div>
                <ul>
                  {issues.map((issue, i) => (
                    <li key={i}>
                      {issue.path !== undefined ? (
                        <button type="button" className="dcb-link-btn" onClick={() => setSelected(issue.path!)}>
                          {issueText(t, issue, actionLabel)}
                        </button>
                      ) : (
                        issueText(t, issue, actionLabel)
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="dcb-builder__preview">
            <div className="dcb-preview-head">
              <span>
                {t('preview')} · {t('previewHint')}
              </span>
              {interactive && <span className="dcb-text-warn">{t('interactiveHint')}</span>}
            </div>
            <div className="dcb-preview" onClick={() => setSelected(null)}>
              <MessageFrame name={botName} avatar={botAvatar}>
                {previewMessage.components.length ? <MessageBody message={previewMessage} selectable mentions={mentions} locale={locale} /> : <p className="dcb-d-muted">{t('emptyMessage')}</p>}
              </MessageFrame>
            </div>
          </div>
        </div>
      </div>
    </BuilderContext.Provider>
  );
}

/** Há botão ou menu cujo ID não é uma das ações conhecidas? (só funciona se outro bot responder) */
function hasUnknownInteractive(list: Component[], actions: BuilderAction[]): boolean {
  const known = new Set(actions.map((a) => a.id));
  let found = false;
  const walk = (c: Component) => {
    const interactive = (c.type === CT.Button && Number(c.style) !== 5) || SELECT_TYPES.includes(c.type);
    if (interactive && !known.has(String(c.custom_id ?? ''))) found = true;
    asList(c.components).forEach(walk);
    if (c.accessory && typeof c.accessory === 'object') walk(c.accessory as Component);
  };
  list.forEach(walk);
  return found;
}

function JsonPanel({ value, onLoad, allowVariablesInUrls }: { value: V2Message; onLoad: (m: V2Message) => void; allowVariablesInUrls: boolean }) {
  const { t: ctxT } = useBuilder();
  const json = useMemo(() => JSON.stringify({ flags: IS_COMPONENTS_V2, components: value.components }, null, 2), [value]);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);

  function apply() {
    try {
      onLoad(normalizeMessage(JSON.parse(text ?? json), { allowVariablesInUrls }));
      setText(null);
      setError(undefined);
    } catch {
      setError(ctxT('invalidJson'));
    }
  }

  return (
    <div className="dcb-list">
      <p className="dcb-hint">{ctxT('jsonHint')}</p>
      <textarea
        className="dcb-json"
        value={text ?? json}
        onChange={(e) => {
          setText(e.target.value);
          setError(undefined);
        }}
        spellCheck={false}
      />
      {error && <p className="dcb-hint dcb-hint--error">{error}</p>}
      <div className="dcb-row">
        <Button variant="primary" onClick={apply} disabled={text === null}>
          <Upload className="dcb-icon" /> {ctxT('load')}
        </Button>
        <Button
          onClick={() => {
            navigator.clipboard?.writeText(text ?? json);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          <Copy className="dcb-icon" /> {copied ? ctxT('copied') : ctxT('copy')}
        </Button>
        <Button
          onClick={() => {
            const url = URL.createObjectURL(new Blob([text ?? json], { type: 'application/json' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = 'mensagem.json';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          <Download className="dcb-icon" /> {ctxT('downloadJson')}
        </Button>
        {text !== null && (
          <Button variant="ghost" onClick={() => setText(null)}>
            {ctxT('discard')}
          </Button>
        )}
      </div>
    </div>
  );
}

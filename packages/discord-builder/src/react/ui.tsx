// Controles básicos do builder. Todos acessíveis (react-aria) e estilizados só pelo styles.css (classes dcb-*).
import { Check, ChevronDown } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import {
  Button as AriaButton,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectValue,
  Switch as AriaSwitch,
} from 'react-aria-components';
import { safeUrl } from '../core/message';
import { cx, useBuilder } from './context';

export function Field({ label, hint, error, children, className }: { label?: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx('dcb-field', className)}>
      {label && <span className="dcb-label">{label}</span>}
      {children}
      {error ? <span className="dcb-hint dcb-hint--error">{error}</span> : hint ? <span className="dcb-hint">{hint}</span> : null}
    </div>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  max,
  mono,
  invalid,
  onBlur,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  max?: number;
  mono?: boolean;
  invalid?: boolean;
  onBlur?: () => void;
  ariaLabel?: string;
}) {
  return (
    <input
      className={cx('dcb-input', mono && 'dcb-input--mono', invalid && 'dcb-input--invalid')}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      placeholder={placeholder}
      maxLength={max}
      aria-label={ariaLabel}
    />
  );
}

export function TextField({ label, value, onChange, placeholder, max, hint }: { label: string; value: string | undefined; onChange: (v: string) => void; placeholder?: string; max?: number; hint?: ReactNode }) {
  return (
    <Field label={label} hint={hint}>
      <TextInput value={value ?? ''} onChange={onChange} placeholder={placeholder} max={max} ariaLabel={label} />
    </Field>
  );
}

export function UrlField({ label, value, onChange, placeholder = 'https://…' }: { label: string; value: string | undefined; onChange: (v: string) => void; placeholder?: string }) {
  const { t, allowVariablesInUrls } = useBuilder();
  const v = value ?? '';
  const bad = Boolean(v) && !safeUrl(v, 512, allowVariablesInUrls);
  return (
    <Field label={label} error={bad ? t('invalidUrl') : undefined}>
      <TextInput value={v} onChange={(x) => onChange(x.trim())} placeholder={placeholder} mono invalid={bad} ariaLabel={label} />
    </Field>
  );
}

export function SwitchField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <AriaSwitch isSelected={checked} onChange={onChange} className="dcb-switch">
      <span className="dcb-switch__track">
        <span className="dcb-switch__thumb" />
      </span>
      <span className="dcb-switch__label">{label}</span>
    </AriaSwitch>
  );
}

export interface SelectOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  /** Texto usado por leitores de tela e na busca por digitação. */
  text?: string;
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <Field label={label ? <span id={id}>{label}</span> : undefined}>
      <AriaSelect
        aria-labelledby={label ? id : undefined}
        aria-label={label ? undefined : placeholder}
        value={value}
        onChange={(k) => k !== null && onChange(String(k))}
        isDisabled={disabled}
        placeholder={placeholder}
        className="dcb-select"
      >
        <AriaButton className="dcb-select__trigger">
          <SelectValue className="dcb-select__value" />
          <ChevronDown className="dcb-icon" aria-hidden />
        </AriaButton>
        <Popover className="dcb-popover dcb-select__popover" placement="bottom start">
          <ListBox className="dcb-listbox">
            {options.map((o) => (
              <ListBoxItem key={o.value} id={o.value} textValue={o.text ?? (typeof o.label === 'string' ? o.label : o.value)} className="dcb-listbox__item">
                {({ isSelected }) => (
                  <>
                    <span className="dcb-listbox__text">
                      <span>{o.label}</span>
                      {o.description && <span className="dcb-listbox__desc">{o.description}</span>}
                    </span>
                    {isSelected && <Check className="dcb-icon dcb-listbox__check" aria-hidden />}
                  </>
                )}
              </ListBoxItem>
            ))}
          </ListBox>
        </Popover>
      </AriaSelect>
    </Field>
  );
}

export function IconButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cx('dcb-icon-btn', danger && 'dcb-icon-btn--danger')}
    >
      {children}
    </button>
  );
}

export function Button({
  children,
  onClick,
  variant = 'outline',
  disabled,
  block,
  dashed,
  title,
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: 'outline' | 'ghost' | 'primary';
  disabled?: boolean;
  block?: boolean;
  dashed?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cx('dcb-btn', `dcb-btn--${variant}`, block && 'dcb-btn--block', dashed && 'dcb-btn--dashed')}
    >
      {children}
    </button>
  );
}

/** Controle segmentado (ex.: Botões | Menu de seleção). */
export function Segmented<T extends string | number | boolean>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="dcb-segmented" role="radiogroup">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={(e) => {
            e.stopPropagation();
            if (o.value !== value) onChange(o.value);
          }}
          className={cx('dcb-segmented__item', o.value === value && 'dcb-segmented__item--active')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

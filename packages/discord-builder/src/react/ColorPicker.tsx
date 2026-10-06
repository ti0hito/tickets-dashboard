// Seletor de cor no estilo do ColorPicker do HeroUI (mesma base: react-aria):
// botão com amostra que abre um popover com paleta rápida, área de saturação/brilho, slider de matiz e campo hex.
import { useState } from 'react';
import {
  Button as AriaButton,
  ColorArea,
  ColorPicker as AriaColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  ColorSwatchPickerItem,
  ColorThumb,
  Dialog,
  DialogTrigger,
  Popover,
  SliderTrack,
  parseColor,
} from 'react-aria-components';
import { DEFAULT_PRESETS } from '../core/constants';
import { colorToInt, intToHex } from '../core/message';
import { createTranslator, type Labels, type Locale } from './i18n';

export interface ColorPickerProps {
  /** Cor em hex ("#5865f2"). `undefined` = sem cor. */
  value: string | undefined;
  onChange: (hex: string | undefined) => void;
  /** Mostra "remover" para voltar a "sem cor". */
  allowNone?: boolean;
  presets?: string[];
  /** Cor mostrada no seletor quando não há valor. */
  fallback?: string;
  label?: string;
  locale?: Locale;
  labels?: Partial<Labels>;
  /** Esconde o campo hex ao lado do botão. */
  hideInput?: boolean;
}

const normalizeHex = (v: string | undefined) => intToHex(colorToInt(v));

export function ColorPicker({ value, onChange, allowNone, presets = DEFAULT_PRESETS, fallback = '#5865f2', label, locale, labels, hideInput }: ColorPickerProps) {
  const t = createTranslator(locale, labels);
  const hex = normalizeHex(value);
  // Texto livre enquanto digita (um hex pela metade ainda não é cor).
  const [draft, setDraft] = useState<string | null>(null);
  // Guarda a cor em HSB: indo e voltando pelo hex, a matiz se perderia quando a saturação chega a 0.
  const [color, setColor] = useState(() => parseColor(hex ?? fallback).toFormat('hsb'));
  if ((hex ?? fallback).toLowerCase() !== color.toString('hex').toLowerCase()) setColor(parseColor(hex ?? fallback).toFormat('hsb'));

  return (
    <div className="dcb-color" data-dcb>
      <AriaColorPicker
        value={color}
        onChange={(c) => {
          setColor(c);
          onChange(c.toString('hex').toLowerCase());
        }}
      >
        <DialogTrigger>
          <AriaButton className="dcb-color__trigger" aria-label={label ?? t('accentColor')}>
            {hex ? <ColorSwatch className="dcb-color__swatch" /> : <span className="dcb-color__swatch dcb-color__swatch--none" />}
          </AriaButton>
          <Popover className="dcb-popover dcb-color__popover" placement="bottom start" offset={8}>
            <Dialog className="dcb-color__dialog" aria-label={label ?? t('accentColor')}>
              <ColorSwatchPicker className="dcb-color__presets" aria-label={t('presets')}>
                {presets.map((p) => (
                  <ColorSwatchPickerItem key={p} color={p} className="dcb-color__preset">
                    <ColorSwatch className="dcb-color__preset-swatch" />
                  </ColorSwatchPickerItem>
                ))}
              </ColorSwatchPicker>
              <ColorArea colorSpace="hsb" xChannel="saturation" yChannel="brightness" className="dcb-color__area" aria-label={t('saturationBrightness')}>
                <ColorThumb className="dcb-color__thumb" />
              </ColorArea>
              <ColorSlider colorSpace="hsb" channel="hue" className="dcb-color__slider" aria-label={t('hue')}>
                <SliderTrack className="dcb-color__track">
                  <ColorThumb className="dcb-color__thumb dcb-color__thumb--slider" />
                </SliderTrack>
              </ColorSlider>
            </Dialog>
          </Popover>
        </DialogTrigger>
      </AriaColorPicker>
      {!hideInput && (
        <input
          className="dcb-input dcb-input--mono dcb-color__input"
          value={draft ?? hex ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            setDraft(v);
            const next = normalizeHex(v);
            if (next) onChange(next);
            else if (!v.trim() && allowNone) onChange(undefined);
          }}
          onBlur={() => setDraft(null)}
          placeholder={allowNone ? t('noColor') : fallback}
          maxLength={7}
          aria-label={label ?? t('accentColor')}
        />
      )}
      {allowNone && hex && (
        <button type="button" className="dcb-link-btn" onClick={() => onChange(undefined)}>
          {t('removeColor')}
        </button>
      )}
    </div>
  );
}

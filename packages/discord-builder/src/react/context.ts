import { createContext, useContext } from 'react';
import type { BuilderAction, BuilderVariable, Mentions } from '../core/types';
import { createTranslator, type Labels, type Locale, type Translate } from './i18n';

export interface BuilderContextValue {
  t: Translate;
  locale: Locale;
  labels?: Partial<Labels>;
  actions: BuilderAction[];
  variables: BuilderVariable[];
  mentions?: Mentions;
  /** Caminho do bloco selecionado ("0.c.2"), compartilhado entre editor e prévia. */
  selected: string | null;
  select: (path: string | null) => void;
  allowVariablesInUrls: boolean;
  defaultAccent: number;
}

export const BuilderContext = createContext<BuilderContextValue>({
  t: createTranslator(),
  locale: 'pt-BR',
  actions: [],
  variables: [],
  selected: null,
  select: () => {},
  allowVariablesInUrls: false,
  defaultAccent: 0x5865f2,
});

export const useBuilder = () => useContext(BuilderContext);

/** Junta classes ignorando valores falsos (sem depender de clsx). */
export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

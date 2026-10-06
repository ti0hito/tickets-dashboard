// Tipos de componente da API do Discord (Components V2) e limites oficiais.

export const CT = {
  ActionRow: 1,
  Button: 2,
  StringSelect: 3,
  UserSelect: 5,
  RoleSelect: 6,
  MentionableSelect: 7,
  ChannelSelect: 8,
  Section: 9,
  TextDisplay: 10,
  Thumbnail: 11,
  MediaGallery: 12,
  File: 13,
  Separator: 14,
  Container: 17,
} as const;

export type ComponentType = (typeof CT)[keyof typeof CT];

export const ButtonStyle = {
  Primary: 1,
  Secondary: 2,
  Success: 3,
  Danger: 4,
  Link: 5,
} as const;

/** Flag que marca a mensagem como Components V2. */
export const IS_COMPONENTS_V2 = 1 << 15;

export const LIMITS = {
  components: 40,
  text: 4000,
  buttonsPerRow: 5,
  sectionTexts: 3,
  galleryItems: 10,
  selectOptions: 25,
  label: 80,
  customId: 100,
  url: 512,
} as const;

/** O que pode ficar solto na mensagem e o que pode ir dentro de um container. */
export const TOP_LEVEL: number[] = [CT.Container, CT.TextDisplay, CT.Section, CT.MediaGallery, CT.Separator, CT.ActionRow];
export const IN_CONTAINER: number[] = [CT.TextDisplay, CT.Section, CT.MediaGallery, CT.Separator, CT.ActionRow];
export const SELECT_TYPES: number[] = [CT.StringSelect, CT.UserSelect, CT.RoleSelect, CT.MentionableSelect, CT.ChannelSelect];

/** Cores dos estilos de botão no cliente do Discord (para a prévia). */
export const BUTTON_COLORS: Record<number, string> = {
  1: '#5865f2',
  2: '#4e5058',
  3: '#248046',
  4: '#da373c',
  5: '#4e5058',
};

/** Paleta rápida do seletor de cor. */
export const DEFAULT_PRESETS = ['#5865f2', '#8b7cf6', '#eb459e', '#ed4245', '#f0b232', '#57f287', '#23a55a', '#00a8fc', '#9146ff', '#ff0000', '#ffffff', '#2b2d31'];

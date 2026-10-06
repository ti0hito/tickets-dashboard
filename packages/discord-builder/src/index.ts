// discord-builder: builder de mensagens Components V2 do Discord para React.
// O núcleo (`./core`) não depende de React e pode rodar no servidor ou num bot.

export * from './core/constants';
export * from './core/message';
export type * from './core/types';
export * from './core/webhook';

export { MessageBuilder, type MessageBuilderProps } from './react/MessageBuilder';
export { MessagePreview, MessageBody, MessageFrame, DiscordMarkdown, type MessagePreviewProps } from './react/Preview';
export { ColorPicker, type ColorPickerProps } from './react/ColorPicker';
export { createTranslator, LOCALES, type Labels, type Locale } from './react/i18n';

// Tipos públicos do pacote.

/** Um componente da API do Discord. Os campos seguem exatamente o formato da API (snake_case). */
export interface Component {
  type: number;
  [key: string]: unknown;
}

/** Mensagem Components V2 (a flag 32768 é aplicada por `toDiscordPayload`). */
export interface V2Message {
  components: Component[];
}

/**
 * Ação que o sistema que usa o builder sabe responder.
 * Aparece como opção no campo "ID" de botões e menus, para o usuário não precisar digitar custom_id.
 */
export interface BuilderAction {
  /** custom_id enviado ao Discord. Pode conter variáveis que o servidor resolve depois (ex.: "painel:{panel_id}"). */
  id: string;
  label: string;
  description?: string;
  /** Onde a ação pode ser usada. Padrão: "button". */
  on?: 'button' | 'select' | 'both';
}

/** Variável que o sistema substitui antes de enviar (ex.: {streamer}). Use sem chaves em `name`. */
export interface BuilderVariable {
  name: string;
  description?: string;
  /** Valor usado na prévia. */
  example?: string;
}

/** Nomes de canais e cargos para a prévia mostrar <#id> e <@&id> como no Discord. */
export interface Mentions {
  channels?: Record<string, string>;
  roles?: Record<string, { name: string; color?: string }>;
}

export interface CleanOptions {
  /** Aceita {variavel} em links (o sistema resolve antes de enviar). */
  allowVariablesInUrls?: boolean;
}

export interface ValidateOptions extends CleanOptions {
  /** custom_ids que precisam aparecer em algum botão ou menu. */
  requiredActions?: string[];
}

export interface Issue {
  /** Caminho do bloco na mensagem ("0.c.2"), quando o problema é de um bloco. */
  path?: string;
  message: string;
}

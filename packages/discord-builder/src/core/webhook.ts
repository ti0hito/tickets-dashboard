// discord-builder/core/webhook — utilitários de webhook do Discord.
// Sem dependência de React: pode rodar no navegador, no servidor ou num bot.
import { toDiscordPayload } from './message';
import type { V2Message } from './types';

// ─────────────────────────────────────────────────────────────────
// Regex
// ─────────────────────────────────────────────────────────────────

/** Valida URLs de webhook do Discord (suporte a ptb. e canary.). */
export const WEBHOOK_URL_RE =
    /^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/(\d{17,20})\/([\w-]{20,})\/?$/;

/** Extrai o ID de uma mensagem a partir de um link ou ID bruto copiado do Discord. */
export const parseWebhookMessageId = (value: string): string =>
    /(\d{17,20})\s*$/.exec(value.trim())?.[1] ?? '';

// ─────────────────────────────────────────────────────────────────
// Tipos públicos
// ─────────────────────────────────────────────────────────────────

/** Informações retornadas pelo GET na URL do webhook. */
export interface WebhookInfo {
    /** true se o webhook pertence a um bot/aplicação (tem application_id). */
    isBotWebhook: boolean;
    /** Nome do webhook conforme cadastrado no Discord. */
    name: string;
    /**
     * URL do avatar no CDN do Discord, ou string vazia se o webhook não tiver avatar.
     * Formato: `https://cdn.discordapp.com/avatars/{id}/{hash}.png`
     */
    avatarUrl: string;
}

/** Opções extras de envio (só aplicadas em mensagens novas; ignoradas no PATCH). */
export interface WebhookSendOptions {
    /** Sobrescreve o nome exibido na mensagem (máx. 80 chars). */
    username?: string;
    /** URL pública de avatar que sobrescreve o avatar padrão do webhook. */
    avatarUrl?: string;
    /** ID de thread/fórum onde a mensagem será postada. */
    threadId?: string;
}

/** Resultado de um envio ou edição via webhook. */
export interface WebhookSendResult {
    ok: boolean;
    /** Dados brutos retornados pelo Discord (quando ok = true). */
    data?: Record<string, unknown>;
    /** Mensagem de erro (quando ok = false). */
    error?: string;
}

// ─────────────────────────────────────────────────────────────────
// fetchWebhookInfo
// ─────────────────────────────────────────────────────────────────

const FALLBACK_INFO: WebhookInfo = { isBotWebhook: false, name: '', avatarUrl: '' };

/**
 * Busca as informações de um webhook via GET na API pública do Discord.
 *
 * - Se `application_id` estiver preenchido, o webhook pertence a um bot/aplicação
 *   e pode receber componentes interativos (botões de ação, menus de seleção).
 * - Retorna também o `name` e `avatarUrl` para preencher campos de envio.
 *
 * @param url URL completa do webhook (validada por WEBHOOK_URL_RE).
 */
export async function fetchWebhookInfo(url: string): Promise<WebhookInfo> {
    try {
        const res = await fetch(url, { method: 'GET' });
        if (!res.ok) return FALLBACK_INFO;
        const data = (await res.json()) as Record<string, unknown>;
        const isBotWebhook = Boolean(data.application_id);
        const name = typeof data.name === 'string' ? data.name : '';
        const avatarUrl =
            typeof data.avatar === 'string' && typeof data.id === 'string'
                ? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png`
                : '';
        return { isBotWebhook, name, avatarUrl };
    } catch {
        return FALLBACK_INFO;
    }
}

// ─────────────────────────────────────────────────────────────────
// sendWebhookMessage
// ─────────────────────────────────────────────────────────────────

/**
 * Envia uma mensagem Components V2 via webhook do Discord (POST).
 *
 * Aplica automaticamente:
 * - `wait=true` — para receber o objeto da mensagem na resposta.
 * - `with_components=true` — necessário para Components V2.
 * - `flags: IS_COMPONENTS_V2` (via toDiscordPayload).
 *
 * @param url     URL completa do webhook.
 * @param message Mensagem V2 construída com o builder.
 * @param options Opções opcionais: username, avatarUrl, threadId.
 */
export async function sendWebhookMessage(
    url: string,
    message: V2Message,
    options: WebhookSendOptions = {},
): Promise<WebhookSendResult> {
    const base = url.trim().replace(/\/$/, '');
    const params = new URLSearchParams({ wait: 'true', with_components: 'true' });
    if (options.threadId?.trim()) params.set('thread_id', options.threadId.trim());

    const body: Record<string, unknown> = { ...toDiscordPayload(message) };
    if (options.username?.trim()) body.username = options.username.trim().slice(0, 80);
    if (options.avatarUrl && /^https?:\/\//i.test(options.avatarUrl)) {
        body.avatar_url = options.avatarUrl;
    }

    try {
        const res = await fetch(`${base}?${params}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({})) as Record<string, unknown>;
        if (!res.ok) {
            return { ok: false, error: (data.message as string | undefined) ?? `HTTP ${res.status}` };
        }
        return { ok: true, data };
    } catch (err) {
        return { ok: false, error: (err as Error).message };
    }
}

// ─────────────────────────────────────────────────────────────────
// uploadDiscordAttachment
// ─────────────────────────────────────────────────────────────────

/**
 * Envia um arquivo como anexo temporário via webhook para obter a URL pública no CDN do Discord,
 * e em seguida apaga a mensagem temporária criada.
 * Útil para uploads de avatar/imagens sem precisar de infraestrutura ou CDN próprio.
 *
 * @param webhookUrl URL completa do webhook do Discord.
 * @param file       Arquivo (Blob ou File) a enviar.
 * @param filename   Nome do arquivo opcional (padrão: nome do File ou 'upload.png').
 */
export async function uploadDiscordAttachment(
    webhookUrl: string,
    file: Blob | File,
    filename: string = (file as File).name || 'upload.png',
): Promise<string> {
    const base = webhookUrl.trim().replace(/\/$/, '');
    if (!base) throw new Error('URL de webhook inválida.');

    const form = new FormData();
    form.append('payload_json', JSON.stringify({ content: '\u200b' }));
    form.append('files[0]', file, filename);

    const postRes = await fetch(`${base}?wait=true`, { method: 'POST', body: form });
    if (!postRes.ok) throw new Error(`Discord: HTTP ${postRes.status}`);
    const postData = (await postRes.json()) as Record<string, unknown>;
    const attachments = postData?.attachments as Array<{ url?: string }> | undefined;
    const discordUrl = attachments?.[0]?.url;
    const msgId = typeof postData?.id === 'string' ? postData.id : '';

    if (msgId) {
        fetch(`${base}/messages/${msgId}`, { method: 'DELETE' }).catch(() => {});
    }

    if (!discordUrl) throw new Error('Discord não retornou URL do anexo.');
    return discordUrl;
}

// ─────────────────────────────────────────────────────────────────
// editWebhookMessage
// ─────────────────────────────────────────────────────────────────

/**
 * Edita uma mensagem existente enviada por este webhook (PATCH).
 *
 * @param url       URL completa do webhook.
 * @param messageId ID ou link da mensagem (aceita o link copiado do Discord).
 * @param message   Novo conteúdo V2.
 * @param options   threadId opcional para mensagens em fórum.
 */
export async function editWebhookMessage(
    url: string,
    messageId: string,
    message: V2Message,
    options: Pick<WebhookSendOptions, 'threadId'> = {},
): Promise<WebhookSendResult> {
    const id = parseWebhookMessageId(messageId);
    if (!id) return { ok: false, error: 'ID de mensagem inválido.' };

    const base = url.trim().replace(/\/$/, '');
    const params = new URLSearchParams({ wait: 'true', with_components: 'true' });
    if (options.threadId?.trim()) params.set('thread_id', options.threadId.trim());

    const body = { ...toDiscordPayload(message) };

    try {
        const res = await fetch(`${base}/messages/${id}?${params}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({})) as Record<string, unknown>;
        if (!res.ok) {
            return { ok: false, error: (data.message as string | undefined) ?? `HTTP ${res.status}` };
        }
        return { ok: true, data };
    } catch (err) {
        return { ok: false, error: (err as Error).message };
    }
}

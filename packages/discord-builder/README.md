# discord-builder

Builder visual de mensagens **Components V2** do Discord para React: editor de blocos com arrastar e soltar, prévia fiel ao cliente do Discord, validação com os limites oficiais, JSON, desfazer/refazer e um seletor de cor no estilo do HeroUI.

O núcleo (`discord-builder/core`) não depende de React: use no servidor ou no bot para limpar, validar e enviar a mensagem que o usuário montou.

## Instalação

Copie a pasta `packages/discord-builder` para o seu projeto (ou publique no npm) e instale as dependências:

```bash
npm install react-aria-components lucide-react
```

O CSS não depende de Tailwind nem de nenhum framework:

```ts
import 'discord-builder/styles.css';
```

## Uso

```tsx
import { MessageBuilder, type V2Message } from 'discord-builder';
import 'discord-builder/styles.css';

function Painel() {
  const [message, setMessage] = useState<V2Message>({ components: [] });

  return (
    <MessageBuilder
      value={message}
      onChange={setMessage}
      botName="Meu Bot"
      botAvatar="https://cdn.discordapp.com/embed/avatars/0.png"
      // Ações que o seu bot responde: aparecem como opções no "ID" de botões e menus.
      actions={[{ id: 'ticket:abrir', label: 'Abrir ticket', description: 'Cria um canal de atendimento' }]}
      // A mensagem precisa ter um botão com essa ação (vira aviso na validação).
      requiredActions={['ticket:abrir']}
      // Variáveis que você troca antes de enviar. `example` aparece na prévia.
      variables={[{ name: 'usuario', description: 'Nome do membro', example: 'Hito' }]}
      onValidate={(issues) => setPodeEnviar(issues.length === 0)}
    />
  );
}
```

### Props do `MessageBuilder`

| Prop | Tipo | Descrição |
| --- | --- | --- |
| `value` / `onChange` | `V2Message` | Mensagem controlada (`{ components }`). |
| `actions` | `BuilderAction[]` | custom_ids que o seu bot entende. `on: 'button' \| 'select' \| 'both'`. |
| `requiredActions` | `string[]` | custom_ids que precisam aparecer na mensagem. |
| `variables` | `BuilderVariable[]` | Variáveis `{nome}` inseridas pela barra do texto. Com variáveis, links aceitam `{nome}`. |
| `mentions` | `Mentions` | Nomes de canais e cargos para a prévia de `<#id>` e `<@&id>`. |
| `botName` / `botAvatar` | `string` | Quem envia, na prévia. |
| `locale` | `'pt-BR' \| 'en-US'` | Idioma da interface. |
| `labels` | `Partial<Labels>` | Sobrescreve qualquer texto da interface. |
| `defaultAccent` | `number` | Cor de containers novos (ex.: `0x5865f2`). |
| `onValidate` | `(issues) => void` | Problemas atuais (vazio = pronto para enviar). |
| `layout` | `'split' \| 'stacked'` | Editor e prévia lado a lado em telas largas, ou um embaixo do outro. |

### Outros componentes

- `MessagePreview` — só a prévia de uma mensagem salva.
- `ColorPicker` — seletor de cor sozinho (`value` em hex, `onChange(hex | undefined)`).

## Enviando a mensagem (servidor ou bot)

```ts
import { applyVariables, normalizeMessage, toDiscordPayload, validateMessage } from 'discord-builder/core';

const message = normalizeMessage(body.message, { allowVariablesInUrls: true }); // limpa campos desconhecidos
if (validateMessage(message).length) throw new Error('Mensagem inválida');

const pronta = applyVariables(message, { usuario: member.displayName });
await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
  method: 'POST',
  headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(toDiscordPayload(pronta)),
});
```

`toDiscordPayload` aplica a flag `IS_COMPONENTS_V2` (32768) e bloqueia menções (`allowed_mentions: { parse: [] }`).

## Enviando ou editando via Webhook do Discord

O pacote inclui utilitários completos para envio, edição e validação de webhooks no navegador ou backend:

```ts
import {
  sendWebhookMessage,
  editWebhookMessage,
  fetchWebhookInfo,
  hasInteractiveComponents,
  uploadDiscordAttachment,
} from 'discord-builder';

// 1. Detecta se o webhook pertence a um bot/aplicação (suporta botões interativos e menus)
const info = await fetchWebhookInfo(webhookUrl);
console.log(info.isBotWebhook, info.name, info.avatarUrl);

// 2. Verifica se a mensagem tem botões/menus que exigem um bot
if (hasInteractiveComponents(message) && !info.isBotWebhook) {
  throw new Error('Webhooks normais só suportam botões com link (URL).');
}

// 3. Envia uma mensagem Components V2 (wait=true e with_components=true automáticos)
const result = await sendWebhookMessage(webhookUrl, message, {
  username: 'Custom Name',
  avatarUrl: 'https://...',
  threadId: '123456789012345678', // opcional para canais de fórum/threads
});

// 4. Ou edita uma mensagem já enviada (aceita ID ou link do Discord)
await editWebhookMessage(webhookUrl, 'https://discord.com/channels/.../123456', message);

// 5. Upload temporário de anexo via webhook para obter URL do CDN do Discord
const cdnUrl = await uploadDiscordAttachment(webhookUrl, imageFile);
```

## Tema

Todas as cores são variáveis CSS com especificidade zero. Para seguir o tema do seu site:

```css
.dcb,
.dcb-popover {
  --dcb-bg: #0b0b0f;
  --dcb-surface: #121218;
  --dcb-surface-2: #1a1a22;
  --dcb-border: #26262f;
  --dcb-text: #fafafa;
  --dcb-muted: #a1a1aa;
  --dcb-accent: #6366f1;
  --dcb-accent-fg: #fff;
  --dcb-radius: 12px;
}
```

Os popovers (menus, selects e o seletor de cor) são renderizados fora do builder, por isso aparecem no seletor acima.

## Licença

MIT.

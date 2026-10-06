import type { TourStep } from "./Tutorial";

// Passo a passo para montar um painel de tickets. Os seletores [data-tour="..."] ficam no Dashboard.
export const TICKET_TUTORIAL_STEPS: TourStep[] = [
  {
    id: "welcome",
    title: "Vamos montar seu painel de tickets",
    body: (
      <>
        <p>Este guia leva você do zero até o painel publicado no Discord, passo a passo.</p>
        <p className="text-zinc-400">Use os botões ou as setas do teclado para navegar. Esc fecha o tutorial. Nada é salvo ou enviado enquanto você só lê.</p>
      </>
    ),
  },
  {
    id: "panel",
    title: "1. Escolha o painel",
    target: '[data-tour="panel-select"]',
    body: (
      <p>
        Cada painel é uma mensagem independente (por exemplo Suporte, Parcerias, Denúncias). Use este seletor para alternar entre eles ou crie um novo em <strong>+ Novo Painel</strong>.
      </p>
    ),
  },
  {
    id: "settings-type",
    title: "2. Botões ou menu?",
    tab: "settings",
    target: '[data-tour="settings-type"]',
    body: (
      <>
        <p>
          Em <strong>Configurações</strong>, escolha como os membros abrem um ticket: <strong>Botões</strong> (um por categoria) ou <strong>Menu de seleção</strong> (melhor quando há muitas categorias).
        </p>
        <p className="text-zinc-400">Logo ao lado, defina o ID do painel (curto, sem espaços) e abaixo o nome que aparece no dashboard.</p>
      </>
    ),
  },
  {
    id: "settings-channels",
    title: "3. Defina os canais (obrigatório)",
    tab: "settings",
    target: '[data-tour="settings-channels"]',
    body: (
      <>
        <p>
          O <strong>Canal do Painel</strong> é onde a mensagem com os botões será publicada. O <strong>Canal de Transcripts</strong> recebe o histórico quando um ticket é fechado.
        </p>
        <p className="text-zinc-400">Sem os dois canais não é possível salvar.</p>
      </>
    ),
  },
  {
    id: "settings-staff",
    title: "4. Equipe de atendimento",
    tab: "settings",
    target: '[data-tour="settings-staff"]',
    body: (
      <p>
        Em <strong>Controle de Acesso</strong>, escolha os cargos administradores do painel e os cargos autorizados a apenas visualizar. O cargo que atende cada categoria é definido no próximo passo.
      </p>
    ),
  },
  {
    id: "categories",
    title: "5. Crie as categorias",
    tab: "categories",
    target: '[data-tour="btn-add-category"]',
    body: (
      <>
        <p>
          Cada categoria é um motivo de ticket e vira um botão (ou uma opção do menu). Clique em <strong>Nova Categoria</strong> e preencha nome, emoji e descrição.
        </p>
        <p className="text-zinc-400">Escolha o cargo que atende e, se quiser, adicione perguntas para o membro responder antes de o ticket abrir.</p>
      </>
    ),
  },
  {
    id: "embed",
    title: "6. Personalize a aparência",
    tab: "embed",
    target: '[data-tour="embed-card"]',
    body: (
      <p>
        Defina título, descrição, cor e imagens da mensagem do painel. O texto aceita o markdown do Discord, como <strong>**negrito**</strong>, listas e títulos.
      </p>
    ),
  },
  {
    id: "preview",
    title: "Prévia em tempo real",
    tab: "embed",
    target: '[data-tour="preview"]',
    body: <p>Em telas largas, a prévia ao lado mostra como a mensagem ficará no Discord enquanto você edita.</p>,
  },
  {
    id: "v2",
    title: "7. Opcional: Mensagem V2",
    tab: "v2",
    target: '[data-tour="v2-toolbar"]',
    body: (
      <>
        <p>
          Quer um layout mais elaborado? Aqui você monta a mensagem com blocos (containers, seções, imagens, separadores). <strong>Converter do embed</strong> traz o embed atual como ponto de partida e <strong>Inserir categorias</strong> adiciona os botões ou o menu das suas categorias.
        </p>
        <p className="text-zinc-400">Os botões precisam usar as ações &quot;Abrir ticket&quot; da lista de IDs; qualquer outro ID o bot não reconhece.</p>
      </>
    ),
  },
  {
    id: "format",
    title: "Escolha o formato publicado",
    tab: "v2",
    target: '[data-tour="format-toggle"]',
    body: <p>Defina qual formato será enviado ao Discord: o <strong>Embed clássico</strong> ou a <strong>Mensagem V2</strong>. O outro continua salvo, mas sem uso.</p>,
  },
  {
    id: "save",
    title: "8. Salve",
    target: '[data-tour="btn-save"]',
    body: <p>Clique em <strong>Salvar</strong> para guardar tudo. É preciso salvar antes de enviar: o envio usa sempre a última versão salva.</p>,
  },
  {
    id: "deploy",
    title: "9. Envie para o Discord",
    target: '[data-tour="btn-deploy"]',
    body: (
      <>
        <p>
          <strong>Enviar</strong> publica o painel no Canal do Painel.
        </p>
        <p className="text-zinc-400">Cada envio posta uma nova mensagem. Se refizer o painel, apague a antiga no Discord.</p>
      </>
    ),
  },
  {
    id: "done",
    title: "Pronto! Teste o painel",
    body: (
      <>
        <p>Abra o canal no Discord e clique em uma categoria para abrir um ticket de teste.</p>
        <p className="text-zinc-400">Para rever este guia a qualquer momento, use o botão <strong>Tutorial</strong> no topo da página.</p>
      </>
    ),
  },
];
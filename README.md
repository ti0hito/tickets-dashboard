# 💻 Nekomura Dashboard

Este é o painel administrativo para o sistema **Nekomura Ticket**. Aqui você pode configurar visualmente todos os aspectos do seu bot de tickets.

## 🚀 Funcionalidades

- **Design de Embed**: Personalize título, descrição, cores e imagens com preview em tempo real.
- **Gestão de Categorias**: Crie e organize categorias com suporte a Drag and Drop.
- **Configuração de Modais**: Adicione perguntas com tipos avançados (Radio, Checkbox, File Upload).
- **Configurações Técnicas**: Gerencie IDs de canais, cargos de suporte e permissões administrativas.

## 🛠️ Tecnologias

- **Framework**: Next.js 16 (App Router)
- **UI**: Tailwind CSS, Shadcn/UI, Lucide React
- **Animações**: Framer Motion
- **Drag & Drop**: @dnd-kit
- **Banco de Dados**: MongoDB via Mongoose

## 📦 Como rodar localmente

1. Certifique-se de que as dependências da raiz do projeto foram instaladas.
2. Dentro desta pasta (`/dashboard`), instale as dependências:
   ```bash
   npm install
   ```
3. Configure o arquivo `.env` com a sua URI do MongoDB.
4. Inicie o servidor:
   ```bash
   npm run dev
   ```

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---
Parte do projeto [Nekomura Ticket System](../README.md).

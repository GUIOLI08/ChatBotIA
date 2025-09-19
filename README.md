# 🤖 WhatsApp Bot com RAG e IA DeepSeek

Bot de atendimento automatizado via WhatsApp, desenvolvido em Node.js, com integração à IA DeepSeek e suporte a RAG (Retrieval-Augmented Generation). Ideal para lojas e serviços que desejam oferecer respostas rápidas e humanizadas com base em uma base de conhecimento local.

## 🚀 Funcionalidades

- Integração com WhatsApp via `whatsapp-web.js`
- Consulta inteligente à base de conhecimento (`knowledge_base.json`)
- Geração de respostas com IA DeepSeek via LM Studio
- Histórico de conversas por usuário
- Interação humanizada com linguagem natural
- Pronto para produção com autenticação local e QR Code

## 🧠 Como funciona

1. O usuário envia uma mensagem via WhatsApp.
2. O bot identifica palavras-chave e busca contexto relevante na base de conhecimento.
3. A IA gera uma resposta combinando o contexto com o histórico da conversa.
4. A resposta é enviada de volta ao usuário de forma amigável e precisa.

## 📁 Estrutura de arquivos

| Arquivo                    | Função                                                                 |
|----------------------------|------------------------------------------------------------------------|
| `index.js`                 | Código principal do bot                                                |
| `knowledge_base.json`      | Base de conhecimento usada para contextualizar respostas               |
| `conversation_history.json`| Histórico de mensagens por usuário (gerado automaticamente)            |
| `session_data/`            | Dados de autenticação do WhatsApp (não versionar)                      |
| `.wwebjs_cache/`           | Cache interno da lib `whatsapp-web.js` (não versionar)                 |

## 🛠️ Tecnologias utilizadas

- Node.js
- [whatsapp-web.js](https://github.com/pedroslopez/whatsapp-web.js)
- LM Studio (API local)
- DeepSeek LLM
- Axios
- QRCode Terminal

## 📦 Instalação

```bash
npm install
node index.js

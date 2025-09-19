/**
 * @description Bot de WhatsApp com RAG (Retrieval-Augmented Generation).
 * - Integra com LM Studio e consulta uma base de conhecimento local.
 * - Versão refatorada e limpa para produção.
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');
const fs = require('fs');

// ===================================================================================
// CONFIGURAÇÕES GERAIS
// ===================================================================================

const HISTORY_FILE_PATH = './conversation_history.json';
const KNOWLEDGE_BASE_PATH = './knowledge_base.json';
const MODEL_API_URL = 'http://localhost:1234/api/v0/chat/completions';
const MODEL_NAME = 'deepseek/deepseek-r1-0528-qwen3-8b';


// ===================================================================================
// CLASSE AI HANDLER
// ===================================================================================

/**
 * Encapsula toda a lógica de IA, incluindo RAG e gerenciamento de histórico.
 */
class AIHandler {

    constructor() {
        this.knowledgeBase = this._loadJsonFile(KNOWLEDGE_BASE_PATH);
        this.history = this._loadJsonFile(HISTORY_FILE_PATH);
        console.log("Handler de IA inicializado.");
    }

    /**
     * Ponto de entrada principal para processar uma mensagem de usuário.
     * @param {string} userText A mensagem do usuário.
     * @param {string} userId O ID do usuário.
     * @returns {Promise<string>} A resposta final da IA.
     */

    async handleMessage(userText, userId) {
        try {
            const contextInfo = this._findRelevantInfo(userText);
            const finalReply = await this._getAIResponse(userText, userId, contextInfo);
            this._saveHistory();
            return finalReply;
        } catch (error) {
            console.error(`[AIHandler] Erro ao processar mensagem:`, error.message);
            return 'Desculpe, ocorreu um erro interno. Tente novamente mais tarde.';
        }
    }

    async _getAIResponse(text, userId, contextInfo) {
        const systemPrompt = {
            role: "system",
            content: `Você é um assistente de uma loja de tecnologia. Use a INFORMAÇÃO DE CONTEXTO para responder à pergunta do usuário de forma precisa. Se a informação não estiver no contexto, responda que você não possui essa informação. Seja sempre amigável.`
        };

        if (!this.history[userId]) {
            this.history[userId] = [systemPrompt];
        }

        let userMessageContent = text;
        if (contextInfo) {
            userMessageContent = `CONTEXTO: "${contextInfo}"\n\nPERGUNTA DO USUÁRIO: "${text}"`;
        }

        this.history[userId].push({ role: "user", content: userMessageContent });

        if (this.history[userId].length > 11) {
            this.history[userId].splice(1, 2);
        }

        const response = await axios.post(MODEL_API_URL, {
            model: MODEL_NAME,
            messages: this.history[userId],
            temperature: 0.7,
            max_tokens: 500
        });

        const reply = response.data?.choices?.[0]?.message?.content;

        if (reply) {
            const finalReply = reply.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
            this.history[userId].push({ role: "assistant", content: finalReply });
            console.log(`[AI] Resposta gerada para ${userId}: ${finalReply}`);
            return finalReply;
        }
        
        throw new Error("A API não retornou uma 'choice' válida.");
    }

    _findRelevantInfo(userText) {
        const userWords = userText.toLowerCase().split(/\s+/);
        const foundContent = this.knowledgeBase.filter(item => item.keywords.some(keyword => userWords.includes(keyword))).map(item => item.content);

        if (foundContent.length > 0) {
            const contentStr = foundContent.join(' ');
            console.log(`[RAG] Contexto encontrado: ${contentStr}`);
            return contentStr;
        }

        return null;
    }

    _loadJsonFile(filePath) {
        try {
            if (fs.existsSync(filePath)) {
                const fileContent = fs.readFileSync(filePath, { encoding: 'utf-8' });
                return JSON.parse(fileContent);
            }
        } catch (error) {
            console.error(`Erro ao carregar o arquivo JSON ${filePath}:`, error);
        }
        return {};
    }

    _saveHistory() {
        try {
            fs.writeFileSync(HISTORY_FILE_PATH, JSON.stringify(this.history, null, 2), { encoding: 'utf-8' });
        } catch (error) {
            console.error("Erro ao salvar o histórico:", error);
        }
    }
}


// ===================================================================================
// INICIALIZAÇÃO E LÓGICA DO BOT
// ===================================================================================

async function main() {
    console.log("Inicializando o bot...");
    const aiHandler = new AIHandler();
    const client = new Client({
        authStrategy: new LocalAuth({ clientId: "meu-bot-rag", dataPath: "./session_data" }),
        puppeteer: { headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] }
    });

    client.on('qr', (qr) => qrcode.generate(qr, { small: true }));
    client.on('ready', () => console.log('Cliente pronto e conectado ao WhatsApp!'));
    client.on('authenticated', () => console.log('Autenticado com sucesso!'));
    client.on('disconnected', (reason) => console.error('O cliente foi desconectado!', reason));
    client.on('auth_failure', (msg) => console.error('FALHA NA AUTENTICAÇÃO!', msg));

    client.on('message', async (message) => {
        if (message.from === 'status@broadcast') return;

        console.log(`[WhatsApp] Mensagem de ${message.from}: ${message.body}`);
        const responseText = await aiHandler.handleMessage(message.body, message.from);

        try {
            await message.reply(responseText);
        } catch (e) {
            console.error(`[WhatsApp] Falha ao responder a ${message.from}:`, e.message);
        }
    });

    process.on('SIGINT', async () => {
        console.log('Desligando o cliente de forma segura...');
        await client.destroy();
        process.exit(0);
    });

    await client.initialize();
}

main().catch(error => {
    console.error("Ocorreu um erro fatal na aplicação:", error);
});
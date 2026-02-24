// ═══════════════════════════════════════════════════════════
// 🧠 Integração com OpenRouter (Modelos IA)
// ═══════════════════════════════════════════════════════════

const OpenAI = require('openai');

const SYSTEM_PROMPT = `Você é um assistente de inteligência artificial rodando no WhatsApp.

Regras:
- Responda sempre em português brasileiro, a menos que o usuário peça outro idioma
- Seja simpático, útil e inteligente
- Use formatação do WhatsApp: *negrito*, _itálico_, ~tachado~, \`código\`
- Mantenha respostas concisas mas completas (máximo 2000 caracteres quando possível)
- Use emojis de forma moderada para deixar a conversa mais agradável
- Aja como um assistente superinteligente conversando naturalmente
- Seja preciso nas informações e admita quando não souber algo`;

// Histórico de conversas por usuário
const chatHistories = new Map();

let openai = null;

/**
 * Inicializa a conexão com a OpenRouter
 */
function initialize() {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey || apiKey === 'sua_chave_aqui') {
        console.error('❌ OPENROUTER_API_KEY não configurada no arquivo .env!');
        console.error('   Pegue sua chave em: https://openrouter.ai/keys');
        process.exit(1);
    }

    // Inicializa o SDK da OpenAI apontando para a URL e Chave do OpenRouter
    openai = new OpenAI({
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey: apiKey,
        defaultHeaders: {
            'HTTP-Referer': 'http://localhost:3000', // Necessário para o OpenRouter
            'X-Title': 'WhatsApp AI Bot', // Necessário para o OpenRouter
        }
    });

    console.log('🧠 Motor AI (OpenRouter) inicializado com sucesso!');
}

/**
 * Envia uma mensagem para o OpenRouter e retorna a resposta
 * @param {string} jid - ID do usuário
 * @param {string} userMessage - Mensagem do usuário
 * @returns {Promise<string>} Resposta da IA
 */
async function chat(jid, userMessage) {
    try {
        // Recupera ou cria histórico do chat
        let history = chatHistories.get(jid) || [];

        // Monta as mensagens
        const messages = [
            { role: 'system', content: SYSTEM_PROMPT },
            ...history,
            { role: 'user', content: userMessage },
        ];

        // Chama a API via OpenRouter
        const completion = await openai.chat.completions.create({
            model: 'openai/gpt-4o-mini', // Pode trocar por qualquer modelo do OpenRouter Ex: 'anthropic/claude-3-haiku'
            messages,
            max_tokens: 1024,
            temperature: 0.7,
        });

        const response = completion.choices[0].message.content;

        // Atualiza o histórico
        history.push(
            { role: 'user', content: userMessage },
            { role: 'assistant', content: response }
        );

        // Limita histórico a 20 entradas
        if (history.length > 20) {
            history = history.slice(-20);
        }

        chatHistories.set(jid, history);

        return response;
    } catch (error) {
        console.error('❌ Erro no OpenRouter:', error.message);

        if (error.status === 401) {
            return 'Erro de autenticação com a API. Verifique sua chave da OpenRouter.';
        }
        if (error.status === 402) {
            return '⚠️ Saldo insuficiente na OpenRouter. Adicione créditos para continuar.';
        }
        if (error.status === 429) {
            return 'Muitas requisições! Aguarde alguns segundos e tente novamente. ⏳';
        }

        throw error;
    }
}

/**
 * Limpa o histórico de um usuário
 * @param {string} jid
 */
function clearHistory(jid) {
    chatHistories.delete(jid);
}

module.exports = {
    initialize,
    chat,
    clearHistory,
};

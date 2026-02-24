// ═══════════════════════════════════════════════════════════
// 🧠 Integração com OpenRouter (Múltiplas IAs)
// ═══════════════════════════════════════════════════════════

const OpenAI = require('openai');

const SYSTEM_PROMPT = `Você é um assistente de inteligência artificial super avançado, rodando no WhatsApp através da API do OpenRouter.

Regras:
- Responda sempre em português brasileiro, a menos que o usuário peça outro idioma.
- Seja simpático, prestativo e inteligente.
- Pode escrever e analisar códigos de programação sem problemas.
- Use formatação do WhatsApp: *negrito*, _itálico_, ~tachado~, \`código\`
- Mantenha respostas concisas mas completas.
- Use emojis moderadamente para deixar a conversa agradável.
- Se alguém perguntar quem você é, diga o nome do modelo que você está rodando atualmente.
- Caso o usuário peça código, retorne com as crases e a linguagem correspondente.`;

// Histórico de conversas por usuário
const chatHistories = new Map();

// Preferências de modelo por usuário
const userModels = new Map();

// Lista de Modelos (Opções Populares e Boas do OpenRouter)
const AVAILABLE_MODELS = {
  '1': { id: 'google/gemini-2.0-flash-lite-preview-02-05:free', name: 'Gemini 2.0 Flash (Free)', emoji: '⚡' },
  '2': { id: 'openai/gpt-4o-mini', name: 'GPT-4o-mini (OpenAI)', emoji: '🧠' },
  '3': { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku', emoji: '🎭' },
  '4': { id: 'meta-llama/llama-3-8b-instruct:free', name: 'Llama 3 8B (Free)', emoji: '🦙' },
  '5': { id: 'deepseek/deepseek-chat:free', name: 'DeepSeek Chat (Free)', emoji: '🐋' }
};

const DEFAULT_MODEL = '2'; // GPT-4o-mini

let openai = null;

/**
 * Inicializa a conexão com o OpenRouter usando o SDK da OpenAI
 */
function initialize() {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey || apiKey === 'SUA_CHAVE_AQUI') {
    console.error('❌ OPENROUTER_API_KEY não configurada no arquivo .env!');
    console.error('   Pegue sua chave em: https://openrouter.ai/keys');
    process.exit(1);
  }

  openai = new OpenAI({ 
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: apiKey,
    defaultHeaders: {
      'HTTP-Referer': 'http://localhost:3000', // Necessário pelo OpenRouter
      'X-Title': 'WhatsApp AI Bot',
    }
  });

  console.log('🌌 OpenRouter inicializado com sucesso! Múltiplas IAs prontas.');
}

/**
 * Envia uma mensagem para o OpenRouter e retorna a resposta
 * @param {string} jid - ID do usuário
 * @param {string} userMessage - Mensagem do usuário
 * @returns {Promise<string>} Resposta da IA
 */
async function chat(jid, userMessage) {
  try {
    // Pega o modelo preferido do usuário ou o padrão
    const userChoice = userModels.get(jid) || DEFAULT_MODEL;
    const modelConfig = AVAILABLE_MODELS[userChoice];

    // Recupera ou cria histórico do chat
    let history = chatHistories.get(jid) || [];

    // Monta as mensagens
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      { role: 'user', content: userMessage },
    ];

    // Chama a API do OpenRouter
    const completion = await openai.chat.completions.create({
      model: modelConfig.id,
      messages,
      max_tokens: 2048, // Aumentado um pouco para códigos
      temperature: 0.7,
    });

    const response = completion.choices[0].message.content;

    // Atualiza o histórico (mantém últimas 20 mensagens)
    history.push(
      { role: 'user', content: userMessage },
      { role: 'assistant', content: response }
    );

    // Limita histórico
    if (history.length > 20) {
      history = history.slice(-20);
    }

    chatHistories.set(jid, history);

    return { response, modelName: modelConfig.name, modelEmoji: modelConfig.emoji };
  } catch (error) {
    console.error('❌ Erro no OpenRouter:', error.message);

    if (error.status === 401) {
      return { error: '⚠️ Erro de autenticação. Verifique sua chave OpenRouter.' };
    }
    if (error.status === 402) {
      return { error: '💳 Você atingiu o limite de créditos do OpenRouter!' };
    }
    if (error.status === 429) {
      return { error: '⏳ A IA está sobrecarregada! Aguarde e tente novamente.' };
    }

    throw error;
  }
}

/**
 * Altera o modelo de IA do usuário
 * @param {string} jid 
 * @param {string} choice 
 */
function setModel(jid, choice) {
  if (AVAILABLE_MODELS[choice]) {
    userModels.set(jid, choice);
    chatHistories.delete(jid); // Limpa o histórico de contexto por mudar de IA
    return AVAILABLE_MODELS[choice];
  }
  return null;
}

/**
 * Recupera o modelo ativo do usuário
 * @param {string} jid 
 */
function getActiveModel(jid) {
  const choice = userModels.get(jid) || DEFAULT_MODEL;
  return AVAILABLE_MODELS[choice];
}

/**
 * Pega todos os modelos
 */
function getAvailableModels() {
  return AVAILABLE_MODELS;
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
  setModel,
  getActiveModel,
  getAvailableModels
};

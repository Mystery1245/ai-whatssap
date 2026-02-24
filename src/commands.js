// ═══════════════════════════════════════════════════════════
// 📋 Sistema de Comandos do Bot
// ═══════════════════════════════════════════════════════════

const sessions = require('./sessions');
const chatgpt = require('./chatgpt');
const messages = require('./messages');
const web = require('./web');

/**
 * Processa uma mensagem recebida e retorna a resposta
 * @param {string} jid - ID do usuário
 * @param {string} text - Texto da mensagem
 * @param {Function} sendMessage - Função para enviar mensagem
 * @returns {Promise<string|null>} Resposta ou null se não houver
 */
async function processMessage(jid, text, sendMessage) {
    const trimmed = text.trim().toLowerCase();

    // ═══ Comandos Regulares e Naturais ═══
    if (trimmed.startsWith('/') || ['limpar', 'limpar conversa', 'apagar mensagens', 'apaga tudo', 'esquece tudo'].includes(trimmed)) {
        // Mapeia palavras naturais para o comando /limpar
        const command = trimmed.startsWith('/') ? trimmed : '/limpar';
        return await handleCommand(jid, command, sendMessage);
    }

    // ═══ Mensagem normal — requer sessão ativa ═══
    if (!sessions.isConnected(jid)) {
        return messages.notConnectedMessage();
    }

    // Processa com a IA
    try {
        const responseData = await chatgpt.chat(jid, text);
        return responseData;
    } catch (error) {
        console.error('❌ Erro ao processar mensagem:', error);
        return messages.errorMessage('Falha ao se comunicar com a IA. Tente novamente.');
    }
}

/**
 * Processa comandos que começam com /
 * @param {string} jid
 * @param {string} messageText
 * @param {Function} sendMessage
 * @returns {Promise<string>}
 */
async function handleCommand(jid, messageText, sendMessage) {
    const args = messageText.split(' ');
    const command = args[0].toLowerCase();
    const rest = args.slice(1).join(' ');

    switch (command) {
        case '/conectar':
        case '/connect': {
            const result = sessions.connect(jid, sendMessage);
            return result.message;
        }

        case '/desconectar':
        case '/disconnect': {
            const result = sessions.disconnect(jid);
            chatgpt.clearHistory(jid);
            return result.message;
        }

        case '/status': {
            return sessions.getStatus(jid);
        }

        case '/auth': {
            if (sessions.isConnected(jid)) {
                return messages.alreadyConnected(sessions.getStatus(jid));
            }
            const code = web.generateAuthCode(jid, sendMessage);
            return messages.authCodeMessage(code);
        }

        case '/jogo':
        case '/play': {
            if (!sessions.isConnected(jid)) {
                return messages.notConnectedMessage();
            }
            const gameName = rest || 'um jogo interativo divertido';
            const prompt = `O usuário decidiu jogar um jogo com você. Ele escolheu: ${gameName}. Assuma o papel do mestre do jogo ou adversário. Apresente as regras ou o estado inicial. Use emojis e a formatação clássica agradável do WhatsApp para desenhar tabuleiros ou separar menus. Aguarde a jogada do usuário.`;
            try {
                const response = await chatgpt.chat(jid, prompt);
                return response;
            } catch (error) {
                return messages.errorMessage('Falha ao iniciar o jogo. Verifique sua chave API.');
            }
        }

        case '/pagamento':
        case '/pagar':
        case '/doar':
        case '/premium': {
            return `💎 *S I S T E M A   P R E M I U M*
━━━━━━━━━━━━━━━━━━━━━━━━━

Apoie o bot ou ative seu plano VIP! ✨

🔑 *Chave PIX (E-mail):*
\`bot@exemplo.com.br\`

📱 *PIX Copia e Cola:*
\`00020126580014br.gov.bcb.pix0136bot@exemplo.com.br5204000053039865802BR5913Desenvolvedor6008BRASILIA62070503***6304ABCD\`

_Envie o comprovante para o administrador para liberar acesso total!_`;
        }

        case '/ajuda':
        case '/help': {
            return messages.helpMessage();
        }

        case '/limpar':
        case '/clear': {
            if (!sessions.isConnected(jid)) {
                return messages.notConnectedMessage();
            }
            chatgpt.clearHistory(jid);
            return messages.clearSuccess();
        }

        default: {
            return `❌ Comando *${command}* não reconhecido.\n\n💡 Envie */ajuda* para ver os comandos disponíveis.`;
        }
    }
}

module.exports = {
    processMessage,
};

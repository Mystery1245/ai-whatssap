// ═══════════════════════════════════════════════════════════
// ⏰ Gerenciamento de Sessões com Tempo Limite
// ═══════════════════════════════════════════════════════════

const messages = require('./messages');

// Armazena sessões ativas: { jid: { startTime, timer, warningTimer } }
const activeSessions = new Map();

// Tempo limite em milissegundos
const TIMEOUT_MINUTES = parseInt(process.env.SESSION_TIMEOUT_MINUTES) || 30;
const TIMEOUT_MS = TIMEOUT_MINUTES * 60 * 1000;
const WARNING_MS = (TIMEOUT_MINUTES - 5) * 60 * 1000; // Aviso 5 min antes

/**
 * Conecta um usuário criando uma sessão com tempo limite
 * @param {string} jid - ID do usuário no WhatsApp
 * @param {Function} sendMessage - Função para enviar mensagem
 * @returns {{ success: boolean, message: string, alreadyConnected: boolean }}
 */
function connect(jid, sendMessage) {
    if (activeSessions.has(jid)) {
        const session = activeSessions.get(jid);
        const remaining = getRemainingMinutes(session);
        return {
            success: true,
            message: messages.alreadyConnected(remaining),
            alreadyConnected: true,
        };
    }

    const session = {
        startTime: Date.now(),
        timer: null,
        warningTimer: null,
    };

    // Timer de aviso (5 min antes de expirar)
    if (TIMEOUT_MINUTES > 5) {
        session.warningTimer = setTimeout(() => {
            sendMessage(jid, messages.sessionWarning(5));
        }, WARNING_MS);
    }

    // Timer de expiração
    session.timer = setTimeout(() => {
        disconnect(jid);
        sendMessage(jid, messages.sessionExpired());
    }, TIMEOUT_MS);

    activeSessions.set(jid, session);

    return {
        success: true,
        message: messages.connectSuccess(TIMEOUT_MINUTES),
        alreadyConnected: false,
    };
}

/**
 * Desconecta um usuário removendo a sessão
 * @param {string} jid - ID do usuário
 * @returns {{ success: boolean, message: string }}
 */
function disconnect(jid) {
    const session = activeSessions.get(jid);
    if (session) {
        clearTimeout(session.timer);
        clearTimeout(session.warningTimer);
        activeSessions.delete(jid);
        return { success: true, message: messages.disconnectSuccess() };
    }
    return { success: false, message: messages.notConnectedMessage() };
}

/**
 * Verifica se um usuário está conectado
 * @param {string} jid
 * @returns {boolean}
 */
function isConnected(jid) {
    return activeSessions.has(jid);
}

/**
 * Retorna os minutos restantes da sessão
 * @param {object} session
 * @returns {number}
 */
function getRemainingMinutes(session) {
    const elapsed = Date.now() - session.startTime;
    const remaining = TIMEOUT_MS - elapsed;
    return Math.max(0, Math.ceil(remaining / 60000));
}

/**
 * Retorna o status da sessão de um usuário
 * @param {string} jid
 * @returns {string}
 */
function getStatus(jid) {
    const session = activeSessions.get(jid);
    if (session) {
        const remaining = getRemainingMinutes(session);
        return messages.statusMessage(true, remaining);
    }
    return messages.statusMessage(false, 0);
}

module.exports = {
    connect,
    disconnect,
    isConnected,
    getStatus,
    TIMEOUT_MINUTES,
};

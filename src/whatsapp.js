// ═══════════════════════════════════════════════════════════
// 📱 Conexão WhatsApp via Baileys
// ═══════════════════════════════════════════════════════════

const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const path = require('path');
const { processMessage } = require('./commands');

const AUTH_DIR = path.join(__dirname, '..', 'auth_info');

// Logger silencioso (Baileys é muito verboso)
const logger = pino({ level: 'silent' });

// Oculta logs excessivos do 'libsignal' que forçam console.log diretamente
const originalConsoleLog = console.log;
console.log = function (...args) {
    if (typeof args[0] === 'string' && (args[0].includes('Closing session:') || args[0].includes('Closing open session'))) {
        return; // Suprime mensagens irritantes de sessão do terminal
    }
    originalConsoleLog.apply(console, args);
};

let sock = null;

/**
 * Função para enviar mensagem
 * @param {string} jid
 * @param {string} text
 */
async function sendMessage(jid, text) {
    try {
        if (sock) {
            await sock.sendMessage(jid, { text });
        }
    } catch (error) {
        console.error('❌ Erro ao enviar mensagem:', error.message);
    }
}

/**
 * Inicia a conexão com o WhatsApp
 */
async function startWhatsApp() {
    console.log('');
    console.log('╔══════════════════════════════════════════╗');
    console.log('║   🤖 CHATGPT - WhatsApp Bot              ║');
    console.log('║   ⚡ Iniciando conexão...                ║');
    console.log('╚══════════════════════════════════════════╝');
    console.log('');

    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
        version,
        logger,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, logger),
        },
        browser: ['Mac OS', 'Chrome', '121.0.0'], // Disfarça como um navegador real para evitar bloqueios do WhatsApp
        printQRInTerminal: false,
        generateHighQualityLinkPreview: false,
        markOnlineOnConnect: false, // Previne loop de reconexão
        syncFullHistory: false, // Previne travamento ao baixar histórico
        keepAliveIntervalMs: 30000,
    });

    // ═══ Eventos de Conexão ═══

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        // QR Code para escanear
        if (qr) {
            console.log('');
            console.log('📱 Escaneie o QR Code abaixo com seu WhatsApp:');
            console.log('   (Configurações > Dispositivos conectados > Conectar dispositivo)');
            console.log('');
            qrcode.generate(qr, { small: true });
            console.log('');
        }

        // Conexão aberta
        if (connection === 'open') {
            console.log('');
            console.log('╔══════════════════════════════════════════╗');
            console.log('║   ✅ CONECTADO COM SUCESSO!              ║');
            console.log('║   🟢 Bot está online e pronto!           ║');
            console.log('╚══════════════════════════════════════════╝');
            console.log('');
            console.log('📋 Aguardando mensagens...');
            console.log('   Envie /conectar de outro número para começar!');
            console.log('');
        }

        // Desconexão
        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            const reason = DisconnectReason;
            const errorMsg = lastDisconnect?.error?.message || 'Desconhecido';

            if (statusCode === reason.loggedOut) {
                console.log('');
                console.log('🔴 Deslogado! Delete a pasta auth_info e reconecte.');
                console.log('');
                process.exit(0);
            } else {
                console.log('');
                console.log(`🔄 Reconectando... (Motivo: ${errorMsg} - Status: ${statusCode})`);
                console.log('');
                // Reconecta automaticamente depois de 3s
                setTimeout(() => startWhatsApp(), 3000);
            }
        }
    });

    // ═══ Salvar credenciais ═══
    sock.ev.on('creds.update', saveCreds);

    // ═══ Mensagens Recebidas ═══
    sock.ev.on('messages.upsert', async ({ messages: msgs, type }) => {
        if (type !== 'notify') return;

        for (const msg of msgs) {
            // Ignora mensagens próprias e de status
            if (msg.key.fromMe) continue;
            if (msg.key.remoteJid === 'status@broadcast') continue;

            // Pega o texto da mensagem
            const text =
                msg.message?.conversation ||
                msg.message?.extendedTextMessage?.text ||
                '';

            if (!text) continue;

            const jid = msg.key.remoteJid;
            const pushName = msg.key.participant
                ? msg.pushName || 'Grupo'
                : msg.pushName || 'Usuário';

            console.log(`📩 ${pushName}: ${text}`);

            try {
                // Mostra "digitando..."
                await sock.sendPresenceUpdate('composing', jid);

                // Processa a mensagem
                const response = await processMessage(jid, text, sendMessage);

                // Para de "digitar"
                await sock.sendPresenceUpdate('paused', jid);

                // Envia resposta
                if (response) {
                    await sendMessage(jid, response);
                    console.log(`🤖 Resposta enviada para ${pushName}`);
                }
            } catch (error) {
                console.error('❌ Erro:', error.message);
                await sendMessage(jid, '❌ Ocorreu um erro. Tente novamente.');
            }
        }
    });
}

module.exports = { startWhatsApp };

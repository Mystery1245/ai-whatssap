// ═══════════════════════════════════════════════════════════
// 🚀 ChatGPT - WhatsApp Bot
// ═══════════════════════════════════════════════════════════
// Bot do WhatsApp com inteligência artificial OpenAI ChatGPT
// ═══════════════════════════════════════════════════════════

require('dotenv').config();

const { startWhatsApp } = require('./whatsapp');
const chatgpt = require('./chatgpt');
const web = require('./web');

async function main() {
    console.log('');
    console.log('🚀 Iniciando ChatGPT WhatsApp Bot...');
    console.log('');

    // Inicializa o OpenRouter (Motor de IA)
    chatgpt.initialize();

    // Inicia Servidor Web Local
    web.startServer();

    // Inicia o WhatsApp
    await startWhatsApp();
}

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
    console.error('💥 Erro fatal:', error.message);
});

process.on('unhandledRejection', (error) => {
    console.error('💥 Promise rejeitada:', error);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('');
    console.log('👋 Bot encerrado. Até logo!');
    process.exit(0);
});

// Inicia!
main().catch((error) => {
    console.error('❌ Erro ao iniciar:', error);
    process.exit(1);
});

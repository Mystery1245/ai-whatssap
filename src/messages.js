// ═══════════════════════════════════════════════════════════
// 🎨 Formatação de Mensagens Bonitas para WhatsApp
// ═══════════════════════════════════════════════════════════

// Símbolos especiais para o design
const SYMBOLS = {
  headerTop: '╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮',
  headerMid: '┃',
  headerBot: '╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯',
  line: '━━━━━━━━━━━━━━━━━━━━━━━━━',
  dot: '✦',
  arrow: '➭',
  robot: '🤖',
  sparkles: '✨',
  success: '✅',
  error: '❌',
  time: '⏳',
  plug: '🔌',
  brain: '🧠',
  warning: '⚠️',
  star: '⭐',
  offline: '💤',
  trash: '🗑️',
  chart: '📊'
};

function welcomeMessage() {
  return `${SYMBOLS.headerTop}
${SYMBOLS.headerMid}  ${SYMBOLS.star} *C H A T G P T* ${SYMBOLS.star}
${SYMBOLS.headerMid}  💻 _WhatsApp Assistant_ 
${SYMBOLS.headerBot}

${SYMBOLS.sparkles} *Olá! Bem-vindo(a) ao seu assistente de IA!*

Eu sou o ChatGPT (Powered by OpenAI), pronto para te ajudar a criar, aprender e resolver problemas.

📋 *M E N U   D E   C O M A N D O S*
${SYMBOLS.line}
${SYMBOLS.arrow} */conectar*   ${SYMBOLS.plug} _Iniciar sessão_
${SYMBOLS.arrow} */auth*       ${SYMBOLS.time} _Login via PC_
${SYMBOLS.arrow} */desconectar* ${SYMBOLS.offline} _Encerrar sessão_
${SYMBOLS.arrow} */status*     ${SYMBOLS.chart} _Ver painel_
${SYMBOLS.arrow} */jogo*       🎮 _Jogar com a IA_
${SYMBOLS.arrow} */pagamento*  💎 _Assinar VIP_
${SYMBOLS.arrow} */limpar*     ${SYMBOLS.trash} _Nova conversa_
${SYMBOLS.arrow} */ajuda*      ${SYMBOLS.star} _Ver este menu_
${SYMBOLS.line}

💡 _Dica: Digite_ */conectar* _para começarmos!_`;
}

function connectSuccess(timeoutMinutes) {
  return `
${SYMBOLS.success} *S I S T E M A   O N L I N E*
${SYMBOLS.line}

${SYMBOLS.plug} *Status:* Conectado com sucesso
${SYMBOLS.time} *Sessão:* ${timeoutMinutes} minutos de acesso
${SYMBOLS.brain} *Motor:* OpenRouter (Use /modelo)

${SYMBOLS.sparkles} *Tudo pronto!* Como posso ajudar você hoje?

_Ideias para começar:_
${SYMBOLS.dot} _"Escreva um e-mail profissional..."_
${SYMBOLS.dot} _"Me explique como funciona um motor..."_
${SYMBOLS.dot} _"Crie um roteiro de viagem para..."_

${SYMBOLS.line}`;
}

function alreadyConnected(remainingMin) {
  return `${SYMBOLS.robot} *IA já está ativa!*

${SYMBOLS.plug} Status: Online e processando
${SYMBOLS.time} Tempo restante: *${remainingMin} minutos*

_Pode continuar sua pergunta normal!_ ✨`;
}

function disconnectSuccess() {
  return `
${SYMBOLS.offline} *D E S C O N E C T A D O*
${SYMBOLS.line}

Sua sessão foi encerrada com segurança.
Foi ótimo conversar com você! 👋

💡 _Volte quando quiser usando_ */conectar*`;
}

function sessionExpired() {
  return `
${SYMBOLS.time} *T E M P O   E S G O T A D O*
${SYMBOLS.line}

Sua sessão de 30 minutos chegou ao fim!
O histórico da conversa foi salvo.

🔄 _Para continuarmos, envie_ */conectar* _novamente._`;
}

function sessionWarning(remainingMin) {
  return `
${SYMBOLS.warning} *A V I S O   D O   S I S T E M A*

Sua sessão irá expirar em *${remainingMin} minutos*!

💡 _Lembre-se de salvar o que precisa ou estender a sessão depois._`;
}

function statusMessage(isConnected, remainingMin) {
  if (!isConnected) {
    return `
${SYMBOLS.chart} *P A I N E L   D E   S T A T U S*
${SYMBOLS.line}

🔴 *Status:* Offline ${SYMBOLS.offline}
🧠 *Motor:* OpenRouter (Múltiplas IAs)

💡 _O assistente está dormindo. Acorde com_ */conectar*`;
  }

  const bar = generateTimeBar(remainingMin, 30);

  return `
${SYMBOLS.chart} *P A I N E L   D E   S T A T U S*
${SYMBOLS.line}

🟢 *Status:* Online ${SYMBOLS.plug}
🧠 *Motor:* OpenRouter (Use /modelo)
${SYMBOLS.time} *Tempo Restante:* ${remainingMin}m

${bar}

💡 _Sessão ativa e funcionando em perfeitas condições!_`;
}

function generateTimeBar(remaining, total) {
  const filled = Math.round((remaining / total) * 10);
  const empty = 10 - filled;
  // Barra estilosa com caracteres de bloco
  return '▓'.repeat(filled) + '░'.repeat(empty) + ` *${Math.round((remaining / total) * 100)}%*`;
}

function helpMessage() {
  return welcomeMessage();
}

function notConnectedMessage() {
  return `
${SYMBOLS.offline} *Assistente Offline!*

Você precisa estabelecer uma conexão primeiro antes de enviar mensagens.

👉 _Digite_ */conectar* _para iniciar a comunicação._`;
}

function errorMessage(error) {
  return `
${SYMBOLS.error} *E R R O   D E   S I S T E M A*
${SYMBOLS.line}

Não foi possível processar sua solicitação.
🔧 _Detalhe:_ ${error || 'Falha interna de comunicação'}

💡 _Por favor, tente novamente em alguns instantes._`;
}

function aiResponse(text, modelName = 'ChatGPT', modelEmoji = SYMBOLS.robot) {
  // Limpa possíveis quebras de linhas duplas excessivas do GPT e adiciona assinatura discreta
  const cleanText = text.replace(/\n{3,}/g, '\n\n');
  return `${modelEmoji} *${modelName}* │\n\n${cleanText}`;
}

function clearSuccess() {
  return `${SYMBOLS.trash} *M E M Ó R I A   L I M P A*
${SYMBOLS.line}

O contexto anterior foi apagado.
✨ _Temos uma tela em branco agora! O que vamos criar?_`;
}

function typingIndicator() {
  return `${SYMBOLS.brain} _Processando..._`;
}

function authCodeMessage(code) {
  return `${SYMBOLS.chart} *A C E S S O   R E M O T O*
${SYMBOLS.line}

${SYMBOLS.plug} Olhe no seu Computador! Vai abrir uma aba no seu navegador.

🔑 Seu Código PIN de acesso é:
*${code}*

_Se perder a aba, acesse: http://localhost:3000/_`;
}

module.exports = {
  welcomeMessage,
  connectSuccess,
  alreadyConnected,
  disconnectSuccess,
  sessionExpired,
  sessionWarning,
  statusMessage,
  helpMessage,
  notConnectedMessage,
  errorMessage,
  aiResponse,
  clearSuccess,
  typingIndicator,
  authCodeMessage,
};

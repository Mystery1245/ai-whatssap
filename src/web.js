const express = require('express');
const open = require('open');
const cors = require('cors');
const sessions = require('./sessions');
const messages = require('./messages');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Armazena códigos de autenticação pendentes { '1234': { jid, sendMessage, timestamp } }
const pendingCodes = new Map();

// Limpa códigos velhos (5 min)
setInterval(() => {
  const now = Date.now();
  for (const [code, data] of pendingCodes.entries()) {
    if (now - data.timestamp > 10 * 60 * 1000) pendingCodes.delete(code);
  }
}, 5 * 60 * 1000);

function generateAuthCode(jid, sendMessage) {
  const code = Math.floor(1000 + Math.random() * 9000).toString();
  pendingCodes.set(code, { jid, sendMessage, timestamp: Date.now() });

  open(`http://localhost:${PORT}`).catch(() => { });
  return code;
}

// ═══ Rotas do Servidor ═══

app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Autenticação AI</title>
  <style>
    :root {
      --bg: #0f172a; var(--card): rgba(30, 41, 59, 0.7);
      --text: #f8fafc; --accent: #3b82f6; --success: #10b981; --error: #ef4444;
    }
    body {
      margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: #0f172a radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.15) 0%, transparent 50%);
      font-family: system-ui, -apple-system, sans-serif; color: white; text-align: center;
    }
    .card {
      background: rgba(30, 41, 59, 0.8); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 3rem; border-radius: 1.5rem; max-width: 400px; width: 100%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);
    }
    h1 { margin-bottom: 0.5rem; }
    p { color: #94a3b8; margin-bottom: 2rem; }
    input {
      width: 100%; padding: 1rem; text-align: center; font-size: 1.5rem; letter-spacing: 0.25rem;
      background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255,255,255,0.2); color: white;
      border-radius: 0.75rem; margin-bottom: 1rem; box-sizing: border-box;
    }
    button {
      width: 100%; padding: 1rem; background: var(--accent); color: white; border: none;
      border-radius: 0.75rem; font-size: 1.1rem; font-weight: bold; cursor: pointer; transition: 0.2s;
    }
    button:hover { background: #2563eb; }
    .success-icon {
      width: 80px; height: 80px; background: var(--success); border-radius: 50%;
      display: inline-flex; align-items: center; justify-content: center; margin-bottom: 1rem;
      font-size: 3rem; box-shadow: 0 0 20px rgba(16, 185, 129, 0.4);
    }
  </style>
</head>
<body>
  <div class="card" id="authScreen">
    <h1>Conectar WhatsApp</h1>
    <p>Digite o PIN de 4 dígitos gerado no bot.</p>
    <input type="text" id="pin" maxlength="4" placeholder="0000" autocomplete="off" autofocus>
    <button onclick="autenticar()">Autenticar Usuário</button>
    <p id="msg" style="color: var(--error); margin-top: 1rem; display: none;"></p>
  </div>

  <div class="card" id="engineDashboard" style="display: none;">
    <div class="success-icon">✓</div>
    <h1>Autenticado com Sucesso!</h1>
    <p>Sua sessão de IA está ativa no WhatsApp agora.</p>
    <p style="font-size: 0.9rem; margin-top: 1rem; color: #64748b;">(Você já pode fechar esta aba e voltar pro celular)</p>
  </div>

  <script>
    async function autenticar() {
      const code = document.getElementById('pin').value;
      const msg = document.getElementById('msg');
      if(code.length !== 4) return (msg.innerText = "Digite 4 dígitos", msg.style.display = "block");

      try {
        const res = await fetch('/api/verify', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ code })
        });
        const data = await res.json();
        
        if (res.ok) {
          document.getElementById('authScreen').style.display = 'none';
          document.getElementById('engineDashboard').style.display = 'block';
        } else {
          msg.innerText = data.error; msg.style.display = 'block';
        }
      } catch (err) {
        msg.innerText = "Erro ao conectar."; msg.style.display = 'block';
      }
    }
  </script>
</body>
</html>
  `);
});

// Endpoint de verificação do PIN
app.post('/api/verify', async (req, res) => {
  const { code } = req.body;
  if (!code || !pendingCodes.has(code)) {
    return res.status(400).json({ error: 'Código inválido ou expirado!' });
  }

  const { jid, sendMessage } = pendingCodes.get(code);

  sessions.connect(jid, sendMessage);

  const timeoutMin = sessions.TIMEOUT_MINUTES;
  await sendMessage(jid, `
${messages.connectSuccess(timeoutMin)}

💻 _Autenticação remota via PC Concluída!_`);

  pendingCodes.delete(code);
  res.json({ success: true, message: 'Autenticado com sucesso!' });
});


function startServer() {
  app.listen(PORT, () => {
    console.log('');
    console.log(`🌐 Servidor de Autenticação na porta ${PORT}`);
    console.log(`   Painel: http://localhost:${PORT}`);
    console.log('');
  });
}

module.exports = {
  startServer,
  generateAuthCode
};

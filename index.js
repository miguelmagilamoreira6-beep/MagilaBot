
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");

async function iniciarBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("auth");

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: ["MagilaBot", "Chrome", "1.0.0"]
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log("QR Code disponível nos logs.");
    }

    if (connection === "open") {
      console.log("MagilaBot conectado!");
    }

    if (connection === "close") {
      const status = lastDisconnect?.error
        ?.output?.statusCode;

      if (status !== DisconnectReason.loggedOut) {
        iniciarBot();
      } else {
        console.log("Sessão encerrada. Será necessário autenticar novamente.");
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];

    if (!msg.message || msg.key.fromMe) return;

    const jid = msg.key.remoteJid;

    const texto =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      "";

    const comando = texto.trim().toLowerCase();

    if (comando === "!ping") {
      await sock.sendMessage(jid, {
        text: "🏓 MagilaBot está online!"
      });
    }

    if (comando === "!menu") {
      await sock.sendMessage(jid, {
        text:
          "🤖 MAGILABOT\n\n" +
          "📌 COMANDOS DISPONÍVEIS\n\n" +
          "!menu - Mostrar comandos\n" +
          "!ping - Verificar funcionamento\n" +
          "!sticker - Criar figurinha\n" +
          "!toimg - Figurinha para imagem\n\n" +
          "🚀 Desenvolvido por MagilaBot"
      });
    }
  });
}

iniciarBot().catch(console.error);

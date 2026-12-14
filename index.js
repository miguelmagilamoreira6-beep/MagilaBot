
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  downloadMediaMessage
} = require("@whiskeysockets/baileys");

const { Sticker, StickerTypes } =
  require("wa-sticker-formatter");

const pino = require("pino");
const qrcode = require("qrcode-terminal");

async function iniciarBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("auth");

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: ["MagilaBot", "Chrome", "1.0.0"]
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection, qr, lastDisconnect }) => {
    if (qr) {
      qrcode.generate(qr, { small: true });
    }

    if (connection === "open") {
      console.log("MagilaBot conectado!");
    }

    if (connection === "close") {
      const status = lastDisconnect?.error?.output?.statusCode;

      if (status !== DisconnectReason.loggedOut) {
        iniciarBot();
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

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
          text: "🤖 MAGILABOT\n\n!menu - Menu\n!ping - Testar bot\n\nEnvie uma imagem com a legenda !sticker para criar uma figurinha."
        });
      }

      const imagem = msg.message.imageMessage;

      if (imagem && imagem.caption?.trim().toLowerCase() === "!sticker") {
        try {
          await sock.sendMessage(jid, {
            text: "⏳ Criando sua figurinha..."
          });

          const buffer = await downloadMediaMessage(
            msg,
            "buffer",
            {},
            { logger: pino({ level: "silent" }) }
          );

          const sticker = new Sticker(buffer, {
            pack: "MagilaBot",
            author: "MagilaBot",
            type: StickerTypes.FULL,
            quality: 70
          });

          await sock.sendMessage(jid, {
            sticker: await sticker.toBuffer()
          });

        } catch (error) {
          console.error(error);
          await sock.sendMessage(jid, {
            text: "❌ Não consegui criar a figurinha."
          });
        }
      }
    }
  });
}

iniciarBot().catch(console.error);
const http = require('http');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('MagilaBot está online! 💜');
});

server.listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Servidor HTTP iniciado!');
});

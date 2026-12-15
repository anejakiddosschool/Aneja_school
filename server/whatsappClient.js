const pino = require("pino");
const WhatsAppAuth = require("./models/WhatsAppAuth");

let client = null;
let io = null;
let currentQrCode = null;
let clientStatus = "connecting";

// Guards that stop overlapping sockets / duplicate reconnect loops.
let generation = 0;
let initInFlight = false;
let reconnectTimer = null;

// Helper: Wipes the session completely from MongoDB Database
async function clearSessionData() {
  try {
    await WhatsAppAuth.deleteMany({});
    console.log("🧹 Session data completely wiped out from MongoDB.");
  } catch (err) {
    console.error("Failed to clear session data from DB:", err);
  }
}

function emitStatus() {
  if (!io) return;
  if (clientStatus === "connected") {
    io.emit("ready", "WhatsApp connected");
  } else if (clientStatus === "qr" && currentQrCode) {
    io.emit("qr", currentQrCode);
  } else if (clientStatus === "connecting") {
    io.emit("connecting", "WhatsApp connecting...");
  } else {
    io.emit("disconnected", "WhatsApp disconnected");
  }
}

function clearReconnectTimer() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function scheduleReconnect(delayMs = 3000) {
  clearReconnectTimer();
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    initWhatsApp(io);
  }, delayMs);
}

// Close the current socket silently and detach all listeners, so a stale
// socket can never emit a QR after a newer socket is already connected.
function teardownClient(oldClient) {
  if (!oldClient) return;
  try {
    if (typeof oldClient.ev?.removeAllListeners === "function") {
      oldClient.ev.removeAllListeners("connection.update");
      oldClient.ev.removeAllListeners("creds.update");
    }
  } catch (err) {
    // ignore
  }
  try {
    if (typeof oldClient.end === "function") {
      oldClient.end(undefined);
    }
  } catch (err) {
    // ignore
  }
}

async function initWhatsApp(ioInstance) {
  if (ioInstance) io = ioInstance;

  // Never run two initializations at the same time.
  if (initInFlight) return;
  initInFlight = true;

  const myGeneration = ++generation;
  clearReconnectTimer();

  try {
    // Close any existing socket before creating a new one.
    if (client) {
      teardownClient(client);
      client = null;
    }

    clientStatus = "connecting";
    currentQrCode = null;
    emitStatus();

    const baileysModule = await import("@whiskeysockets/baileys");
    const makeWASocket = baileysModule.default?.default || baileysModule.default || baileysModule.makeWASocket;
    const DisconnectReason = baileysModule.DisconnectReason;
    const fetchLatestBaileysVersion = baileysModule.fetchLatestBaileysVersion;
    const Browsers = baileysModule.Browsers;
    const { proto, BufferJSON, initAuthCreds } = baileysModule;

    // =========================================================
    // CUSTOM MONGODB AUTH ADAPTER FOR BAILEYS
    // =========================================================
    async function useMongoDBAuthState() {
      const writeData = async (data, id) => {
        const informationToStore = JSON.stringify(data, BufferJSON.replacer);
        await WhatsAppAuth.updateOne(
          { _id: id },
          { $set: { data: informationToStore } },
          { upsert: true }
        );
      };

      const readData = async (id) => {
        try {
          const doc = await WhatsAppAuth.findOne({ _id: id });
          if (doc && doc.data) {
            return JSON.parse(doc.data, BufferJSON.reviver);
          }
          return null;
        } catch (error) {
          return null;
        }
      };

      const removeData = async (id) => {
        try {
          await WhatsAppAuth.deleteOne({ _id: id });
        } catch (error) {}
      };

      const creds = (await readData("creds")) || initAuthCreds();

      return {
        state: {
          creds,
          keys: {
            get: async (type, ids) => {
              const data = {};
              await Promise.all(
                ids.map(async (id) => {
                  let value = await readData(`${type}-${id}`);
                  if (type === "app-state-sync-key" && value) {
                    value = proto.Message.AppStateSyncKeyData.fromObject(value);
                  }
                  data[id] = value;
                })
              );
              return data;
            },
            set: async (data) => {
              const tasks = [];
              for (const category in data) {
                for (const id in data[category]) {
                  const value = data[category][id];
                  const key = `${category}-${id}`;
                  if (value) {
                    tasks.push(writeData(value, key));
                  } else {
                    tasks.push(removeData(key));
                  }
                }
              }
              await Promise.all(tasks);
            },
          },
        },
        saveCreds: () => writeData(creds, "creds"),
      };
    }

    const { state, saveCreds } = await useMongoDBAuthState();
    const { version } = await fetchLatestBaileysVersion();

    if (myGeneration !== generation) {
      // Another init started while we were loading; abort this one.
      return;
    }

    const sock = makeWASocket({
      version,
      auth: state,
      printQRInTerminal: false,
      logger: pino({ level: "silent" }),
      browser: Browsers.macOS("Desktop"),
      syncFullHistory: false,
      markOnlineOnConnect: true,
      defaultQueryTimeoutMs: 60000,
    });

    client = sock;

    sock.ev.on("creds.update", saveCreds);

    let isConnected = false;

    sock.ev.on("connection.update", async (update) => {
      // Ignore events from any socket that is no longer the active one.
      if (myGeneration !== generation || sock !== client) return;

      const { connection, lastDisconnect, qr } = update;

      if (connection === "open") {
        isConnected = true;
        clientStatus = "connected";
        currentQrCode = null;
        clearReconnectTimer();
        console.log("✅ WhatsApp successfully connected & synced to MongoDB!");
        emitStatus();
        return;
      }

      // Never publish a QR once this socket is open.
      if (qr && !isConnected && clientStatus !== "connected") {
        currentQrCode = qr;
        clientStatus = "qr";
        console.log("QR Code generated for scanning.");
        emitStatus();
        return;
      }

      if (connection === "close") {
        isConnected = false;
        currentQrCode = null;

        const statusCode = lastDisconnect?.error?.output?.statusCode;
        console.log(`Connection closed. Status code: ${statusCode}`);

        const isLoggedOut = statusCode === DisconnectReason.loggedOut;
        const isRestartRequired = statusCode === DisconnectReason.restartRequired;
        const isReplaced = statusCode === DisconnectReason.connectionReplaced;

        if (isReplaced) {
          // Another server instance is using the same WhatsApp session.
          // Reconnecting immediately would make the two instances kick each
          // other forever, so wait a long time before retrying.
          console.log("⚠️ WhatsApp connection replaced by another instance. Waiting before retry.");
          clientStatus = "disconnected";
          emitStatus();
          scheduleReconnect(60000);
          return;
        }

        if (isLoggedOut) {
          console.log("🚫 Logged out from WhatsApp completely.");
          clientStatus = "disconnected";
          emitStatus();
          await clearSessionData();
          scheduleReconnect(3000);
        } else {
          // Drops, restartRequired (515), etc. Keep auth state and reconnect.
          // 515 is normal right after a successful QR pairing.
          clientStatus = "connecting";
          emitStatus();
          scheduleReconnect(isRestartRequired ? 1500 : 3000);
        }
      }
    });
  } catch (error) {
    console.error("Failed to initialize WhatsApp (Baileys):", error);
    if (myGeneration === generation) {
      clientStatus = "disconnected";
      currentQrCode = null;
      emitStatus();
      scheduleReconnect(5000);
    }
  } finally {
    initInFlight = false;
  }
}

async function logoutWhatsApp() {
  console.log("Manual logout triggered from Frontend...");

  // Bump generation first so the close events from this socket are ignored.
  generation += 1;
  clearReconnectTimer();

  const oldClient = client;
  client = null;
  if (oldClient) {
    try {
      oldClient.ev?.removeAllListeners?.("connection.update");
      oldClient.ev?.removeAllListeners?.("creds.update");
    } catch (err) {}
    try {
      await oldClient.logout();
      console.log("Logout signal delivered and confirmed by server.");
    } catch (err) {
      console.log("Logout signal soft error (continuing local cleanup):", err.message);
    }
    teardownClient(oldClient);
  }

  clientStatus = "disconnected";
  currentQrCode = null;
  await clearSessionData();
  emitStatus();

  // Start a fresh session so a new QR is ready when the admin reconnects.
  scheduleReconnect(1500);
}

async function sendWhatsAppMessage(phoneNumber, message) {
  if (clientStatus !== "connected" || !client) {
    throw new Error("WhatsApp client not ready.");
  }

  const formattedPhone = phoneNumber.replace(/\D/g, "");
  const jid = `${formattedPhone.startsWith("91") ? formattedPhone : "91" + formattedPhone}@s.whatsapp.net`;

  await client.sendMessage(jid, { text: message });
  console.log(`📩 Message sent to ${formattedPhone}`);
}

// Send a PDF document via WhatsApp
async function sendWhatsAppDocument(phoneNumber, pdfBuffer, fileName, caption) {
  if (clientStatus !== "connected" || !client) {
    throw new Error("WhatsApp client not ready.");
  }

  const formattedPhone = phoneNumber.replace(/\D/g, "");
  const jid = `${formattedPhone.startsWith("91") ? formattedPhone : "91" + formattedPhone}@s.whatsapp.net`;

  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) {
    throw new Error("Invalid PDF buffer.");
  }

  await client.sendMessage(jid, {
    document: pdfBuffer,
    mimetype: "application/pdf",
    fileName: fileName || "test-result.pdf",
    caption: caption || "📄 Test Result",
    fileLength: pdfBuffer.length,
  });
  console.log(`📎 PDF (${(pdfBuffer.length / 1024).toFixed(1)}KB) sent to ${formattedPhone}`);
}

function getClient() {
  return client;
}

module.exports = {
  initWhatsApp,
  sendWhatsAppMessage,
  sendWhatsAppDocument,
  getQrCode: () => currentQrCode,
  getClientStatus: () => clientStatus,
  logoutWhatsApp,
  getClient,
};

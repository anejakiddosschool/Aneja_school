const express = require("express");
const router = express.Router();
const axios = require("axios");
const { getClient, getQrCode, getClientStatus, logoutWhatsApp, initWhatsApp } = require("../whatsappClient");

// In-memory progress store for bulk sends
const bulkProgressStore = new Map();

router.get("/status", (req, res) => {
  const status = getClientStatus();
  if (status === "connected") return res.json({ status: "connected" });
  if (status === "qr" && getQrCode()) return res.json({ status: "qr", qrCode: getQrCode() });
  if (status === "connecting") return res.json({ status: "connecting" });
  return res.json({ status: "disconnected" });
});

// Logout WhatsApp device (stays disconnected until manually reconnected)
router.post("/logout", async (req, res) => {
  try {
    await logoutWhatsApp();
    return res.json({ message: "WhatsApp logged out" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Reconnect WhatsApp client
router.post("/reconnect", async (req, res) => {
  try {
    const io = req.app.get("io");
    if (!io) {
      return res.status(500).json({ message: "Socket.io not available" });
    }
    if (getClientStatus() === "connected") {
      return res.json({ message: "WhatsApp already connected" });
    }
    await initWhatsApp(io);
    return res.json({ message: "WhatsApp reconnection initiated" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Get progress for a bulk send session
router.get("/import-progress/:sessionId", (req, res) => {
  const progress = bulkProgressStore.get(req.params.sessionId);
  if (!progress) {
    return res.status(404).json({ message: "No active bulk session" });
  }
  res.json(progress);
});

function safePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  return digits.length === 10 ? `91${digits}` : digits;
}

function safeFileName(name) {
  return String(name || "Student").replace(/[^\w\-]+/g, "_").slice(0, 60);
}

// Send report cards / report PDFs via WhatsApp with rate limiting
router.post("/send-report-links", async (req, res) => {
  const whatsappClient = getClient();

  if (getClientStatus() !== "connected" || !whatsappClient) {
    return res.status(503).json({ message: "WhatsApp client not connected. Please scan QR code first." });
  }

  const { students, sessionId, delayMs = 3000 } = req.body;
  if (!Array.isArray(students) || !students.length) {
    return res.status(400).json({ message: "No students provided" });
  }

  const sessionIdVal = sessionId || `bulk_${Date.now()}`;
  bulkProgressStore.set(sessionIdVal, {
    total: students.length,
    sent: 0,
    failed: 0,
    current: 0,
    status: "processing",
    results: [],
  });

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // Process in background so the response returns immediately.
  (async () => {
    for (let i = 0; i < students.length; i++) {
      const student = students[i];
      const session = bulkProgressStore.get(sessionIdVal);
      if (!session) break;

      session.current = i + 1;
      bulkProgressStore.set(sessionIdVal, session);

      let status = "sent";
      let errorMessage = null;

      try {
        const phone = safePhone(student.parentPhone);
        if (!phone) {
          throw new Error("Parent phone number missing");
        }
        const waChatId = `${phone}@s.whatsapp.net`;

        const captionText = student.message
          ? `Dear Parent,\n${student.message}\n\nStudent: ${student.fullName}\n\n-- School Team`
          : `Dear Parent,\nPlease find the attached report card for ${student.fullName}.\n\n-- School Team`;

        const fileName = `${safeFileName(student.fullName)}_Report.pdf`;

        if (student.pdfData) {
          const pdfBuffer = Buffer.from(student.pdfData, "base64");
          await whatsappClient.sendMessage(waChatId, {
            document: pdfBuffer,
            mimetype: "application/pdf",
            fileName,
            caption: captionText,
            fileLength: pdfBuffer.length,
          });
        } else if (student.reportLink && student.reportLink.trim() !== "") {
          try {
            const pdfBuffer = await downloadFile(student.reportLink);
            const ext = student.reportLink.split(".").pop().toLowerCase();

            if (["jpg", "jpeg", "png"].includes(ext)) {
              await whatsappClient.sendMessage(waChatId, {
                image: pdfBuffer,
                caption: captionText,
              });
            } else {
              await whatsappClient.sendMessage(waChatId, {
                document: pdfBuffer,
                mimetype: "application/pdf",
                fileName,
                caption: captionText,
                fileLength: pdfBuffer.length,
              });
            }
          } catch (downloadErr) {
            await whatsappClient.sendMessage(waChatId, {
              document: { url: student.reportLink },
              mimetype: "application/pdf",
              fileName,
              caption: captionText,
            });
          }
        } else if (student.reportType === "custom" && student.message) {
          await whatsappClient.sendMessage(waChatId, { text: student.message });
        } else {
          await whatsappClient.sendMessage(waChatId, {
            text: `Hello ${student.parentName || "Parent"},\n\nThe report card for ${student.fullName} is not available yet. Please contact the school office.\n\n-- School Team`,
          });
        }
      } catch (error) {
        status = "failed";
        errorMessage = error.message;
        console.error(`Failed to send report to ${student.fullName}:`, error.message);
      }

      if (status === "sent") session.sent++;
      else session.failed++;

      session.results.push({
        studentId: student.id,
        studentName: student.fullName,
        status,
        error: errorMessage,
      });

      bulkProgressStore.set(sessionIdVal, session);

      if (i < students.length - 1) {
        await delay(delayMs);
      }
    }

    const session = bulkProgressStore.get(sessionIdVal);
    if (session) {
      session.status = "completed";
      session.current = session.total;
      bulkProgressStore.set(sessionIdVal, session);
    }

    // Clean up the progress record after 30 minutes.
    setTimeout(() => bulkProgressStore.delete(sessionIdVal), 30 * 60 * 1000);
  })();

  res.json({
    message: "Bulk send started",
    sessionId: sessionIdVal,
    total: students.length,
  });
});

async function downloadFile(fileUrl) {
  const response = await axios.get(fileUrl, {
    responseType: "arraybuffer",
    timeout: 30000,
  });
  return Buffer.from(response.data);
}

module.exports = router;

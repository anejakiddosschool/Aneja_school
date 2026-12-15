require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
require("./config/webPushConfig");
const { initWhatsApp, getClientStatus, getQrCode } = require("./whatsappClient");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");

const User = require("./models/User");
const { errorHandler, notFound } = require('./middleware/errorMiddleware');

// --- 1. Import ALL your routes first ---
const studentRoutes = require("./routes/studentRoutes");
const subjectRoutes = require("./routes/subjectRoutes");
const gradeRoutes = require("./routes/gradeRoutes");
const reportRoutes = require("./routes/behavioralReportRoutes");
const authRoutes = require("./routes/authRoutes");
const passwordRoutes = require("./routes/passwordRoutes");
const rankRoutes = require("./routes/rankRoutes");
const rosterRoutes = require("./routes/rosterRoutes");
const assessmentTypeRoutes = require("./routes/assessmentTypeRoutes");
const userRoutes = require("./routes/userRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const studentAuthRoutes = require("./routes/studentAuthRoutes");
const notificationsRoutes = require("./routes/notificationRoutes");
const whatsappRoutes = require("./routes/whatsappRoutes");
const customMessageRoutes = require("./routes/customMessageRoutes");
const personalMessageRoutes = require("./routes/personalMessageRoutes");
const classRoutes = require("./routes/classRoutes");
const customTestRoutes = require("./routes/customTestRoutes");
const foundationTestRoutes = require("./routes/foundationTestRoutes");

connectDB();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      const allowed = [
        "http://localhost:5173",
        "http://localhost:5174",
        "https://rms.anejakiddosschool.com",
      ];
      if (!origin || allowed.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

const onlineUsers = new Map();
io.on("connection", (socket) => {
  // Sync current WhatsApp status to the (re)connected client so it reflects
  // connected / qr / disconnected immediately, even if it missed the initial broadcast.
  const waStatus = getClientStatus();
  if (waStatus === "connected") {
    socket.emit("ready", "WhatsApp connected");
  } else if (waStatus === "qr" && getQrCode()) {
    socket.emit("qr", getQrCode());
  } else if (waStatus === "connecting") {
    socket.emit("connecting", "WhatsApp connecting...");
  } else {
    socket.emit("disconnected", "WhatsApp disconnected");
  }

  socket.on("addNewUser", (userId) => {
    onlineUsers.set(userId, socket.id);
  });

  socket.on("addParentUser", (studentId) => {
    onlineUsers.set(studentId, socket.id);
  });

  socket.on("disconnect", () => {
    onlineUsers.forEach((socketId, userId) => {
      if (socketId === socket.id) onlineUsers.delete(userId);
    });
  });
});
// initialize WhatsApp client (after Socket.IO is ready)
// Set WHATSAPP_ENABLED=false in local/dev .env so a local server does not
// steal the WhatsApp session from production.
if (process.env.WHATSAPP_ENABLED !== "false") {
  initWhatsApp(io);
}
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use(express.static(path.join(__dirname, "public")));

// Performance headers
app.use((req, res, next) => {
  // Cache static assets for 1 hour
  if (req.url.match(/\.(css|js|png|jpg|jpeg|gif|ico|svg)$/)) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});
app.use("/api/students", studentRoutes);
app.use("/api/users", userRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/grades", gradeRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/auth/forgot", passwordRoutes);
app.use("/api/ranks", rankRoutes);
app.use("/api/rosters", rosterRoutes);
app.use("/api/assessment-types", assessmentTypeRoutes);
app.use("/api/student-auth", studentAuthRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/whatsapp", whatsappRoutes);
app.use("/api/whatsapp", customMessageRoutes);
app.use("/api/whatsapp", personalMessageRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/custom-tests", customTestRoutes);
app.use("/api/foundation-tests", foundationTestRoutes);

// Error handling middleware (must be after routes)
app.use(notFound);
app.use(errorHandler);

// Tumhare existing middleware (cors, express.json) ke baad ye line add kardo
app.get("/", (req, res) => {
  res.status(200).send("✅ Aneja Kiddos School Backend API is Live and Running!");
});




const seedAdminUser = async () => {
  try {
    const adminExists = await User.findOne({ role: "admin" });

    if (adminExists) {
      console.log("Admin user already exists. Seeding not required.");
      return;
    }

    console.log("No admin user found. Creating default admin...");

    await User.create({
      fullName: "Default Admin",
      username: process.env.ADMIN_USERNAME || "admin",
      password: process.env.ADMIN_PASSWORD || "admin@123",
      role: "admin",
    });

    console.log("Default admin user created successfully!");
  } catch (error) {
    console.error("Error during admin user seeding:", error);
  }
};

// const PORT = process.env.PORT || 5001;
// server.listen(PORT,'0.0.0.0', () => {
//   console.log(`Server running on port ${PORT}`);
//   seedAdminUser();
// });

const PORT = process.env.PORT || 5001;
const HOST = process.env.IP || '::';

server.listen(PORT, HOST, () => {
  console.log(`Server running on ${HOST}:${PORT}`);
  seedAdminUser();
});

app.set("socketio", io);
app.set("onlineUsers", onlineUsers);

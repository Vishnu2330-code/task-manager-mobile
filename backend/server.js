require("dotenv").config();

const os = require("os");
const mongoose = require("mongoose");
const app = require("./app");
const connectDB = require("./config/db");

const PORT = Number(process.env.PORT) || 5000;

function getLanIp() {
  const interfaces = os.networkInterfaces();
  for (const list of Object.values(interfaces)) {
    for (const iface of list || []) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "127.0.0.1";
}

async function startServer() {
  try {
    if (!process.env.JWT_ACCESS_SECRET) {
      throw new Error("JWT_ACCESS_SECRET is missing");
    }

    if (process.env.JWT_ACCESS_SECRET === "PASTE_GENERATED_SECRET_HERE") {
      console.warn(
        "WARNING: Replace placeholder JWT_ACCESS_SECRET in backend/.env before production deployment."
      );
    }

    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing");
    }

    await connectDB();

    const server = app.listen(PORT, "0.0.0.0", () => {
      const lanIp = getLanIp();
      console.log(`Backend running on http://0.0.0.0:${PORT}`);
      console.log(`Local API URL: http://127.0.0.1:${PORT}/api`);
      console.log(`LAN API URL:   http://${lanIp}:${PORT}/api`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Shutting down cleanly...`);
      server.close(async () => {
        await mongoose.disconnect().catch(() => {});
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();

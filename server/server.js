const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const http = require("http");
const mongoose = require("mongoose");
const { env, assertRequiredEnv } = require("./config/env");
const connectDB = require("./config/db");
const logger = require("./utils/logger");
const app = require("./app");
const { initSocket } = require("./sockets");
const { sendDueReminders } = require("./controllers/sessionController");
const { ensureBaseData } = require("./utils/bootstrap");

async function start() {
  try {
    assertRequiredEnv();
    await connectDB(env.MONGO_URI);
    await ensureBaseData();
  } catch (error) {
    logger.error(`Startup failed: ${error.message}`);
    process.exit(1);
  }

  const server = http.createServer(app);
  initSocket(server);
  server.listen(env.PORT, () => logger.info(`SkillConnect API listening on port ${env.PORT} (${env.NODE_ENV})`));

  // Session reminders: checks every 5 minutes for sessions starting within the hour.
  const reminderTimer = setInterval(() => {
    sendDueReminders()
      .then((n) => n && logger.info(`Sent reminders for ${n} session(s)`))
      .catch((e) => logger.warn(`Reminder job failed: ${e.message}`));
  }, 5 * 60 * 1000);

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down`);
    clearInterval(reminderTimer);
    server.close(() => mongoose.connection.close().finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("unhandledRejection", (reason) => logger.error(`Unhandled rejection: ${reason}`));
}

start();

const fs = require("fs");
const path = require("path");
const winston = require("winston");

const isTest = process.env.NODE_ENV === "test";
const isProd = process.env.NODE_ENV === "production";
const logDir = path.join(__dirname, "..", "logs");

const transports = [
  new winston.transports.Console({
    silent: isTest,
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.printf(({ level, message, timestamp }) => `${timestamp} ${level}: ${message}`)
    ),
  }),
];

// File logs locally; Render and other hosts collect stdout instead.
if (!isTest && !isProd) {
  if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
  transports.push(
    new winston.transports.File({ filename: path.join(logDir, "error.log"), level: "error" }),
    new winston.transports.File({ filename: path.join(logDir, "combined.log") })
  );
}

const logger = winston.createLogger({
  level: isProd ? "info" : "debug",
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports,
});

module.exports = logger;

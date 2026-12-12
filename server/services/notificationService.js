const Notification = require("../models/Notification");
const User = require("../models/User");
const { emitToUser } = require("../sockets");
const { sendEmail } = require("./emailService");
const { env } = require("../config/env");
const logger = require("../utils/logger");

// Maps notification types to the preference switch that controls them.
const PREF_KEY = {
  connection_request: "connections",
  connection_accepted: "connections",
  connection_rejected: "connections",
  message: "messages",
  session_request: "sessions",
  session_accepted: "sessions",
  session_rejected: "sessions",
  session_rescheduled: "sessions",
  session_cancelled: "sessions",
  session_completed: "sessions",
  session_reminder: "sessions",
  review: "reviews",
};

const EMAIL_KEY = {
  session_request: "sessions",
  session_accepted: "sessions",
  session_cancelled: "sessions",
  session_reminder: "sessions",
  connection_request: "connections",
};

async function notify({ recipient, sender, type, message, link = "" }) {
  try {
    const user = await User.findById(recipient).select("settings email name status").lean();
    if (!user || user.status !== "active") return null;
    const prefs = (user.settings && user.settings.notifications) || {};
    const key = PREF_KEY[type];
    if (key && prefs[key] === false) return null;

    const doc = await Notification.create({ recipient, sender, type, message, link });
    const populated = await doc.populate("sender", "name avatar");
    emitToUser(recipient, "notification:new", populated.toJSON());

    const emailKey = EMAIL_KEY[type];
    const emailPrefs = (user.settings && user.settings.email) || {};
    if (emailKey && emailPrefs[emailKey]) {
      sendEmail({
        to: user.email,
        subject: `SkillConnect: ${message}`,
        title: `Hi ${user.name},`,
        body: message,
        cta: link ? { label: "Open SkillConnect", url: `${env.CLIENT_URL}${link}` } : undefined,
      }).catch(() => {});
    }
    return doc;
  } catch (error) {
    logger.warn(`Notification failed: ${error.message}`);
    return null;
  }
}

module.exports = { notify };

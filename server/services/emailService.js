const nodemailer = require("nodemailer");
const { env } = require("../config/env");
const logger = require("../utils/logger");

const isEmailConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transporter = isEmailConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

const layout = (title, body, cta) => `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#1b2559">
    <h2 style="color:#1e2a5a;margin:0 0 12px">${title}</h2>
    <div style="font-size:15px;line-height:1.6;color:#3b4470">${body}</div>
    ${cta ? `<p style="margin:24px 0"><a href="${cta.url}" style="background:#5b3fd6;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${cta.label}</a></p><p style="font-size:12px;color:#7a819c">Or paste this link: ${cta.url}</p>` : ""}
    <p style="font-size:12px;color:#7a819c;margin-top:32px">SkillConnect · peer-to-peer skill exchange</p>
  </div>`;

async function sendEmail({ to, subject, title, body, cta }) {
  if (!isEmailConfigured) {
    // Without SMTP, log the email so links still work during local development.
    if (!env.isTest) logger.info(`[email not configured] To: ${to} | ${subject}${cta ? ` | ${cta.url}` : ""}`);
    return { delivered: false };
  }
  try {
    await transporter.sendMail({ from: env.EMAIL_FROM, to, subject, html: layout(title, body, cta) });
    return { delivered: true };
  } catch (error) {
    logger.error(`Email to ${to} failed: ${error.message}`);
    return { delivered: false, error: error.message };
  }
}

const sendVerificationEmail = (user, token) =>
  sendEmail({
    to: user.email,
    subject: "Verify your SkillConnect email",
    title: `Welcome, ${user.name}`,
    body: "Confirm your email address to finish setting up your SkillConnect account. The link expires in 24 hours.",
    cta: { label: "Verify email", url: `${env.CLIENT_URL}/verify-email?token=${token}` },
  });

const sendPasswordResetEmail = (user, token) =>
  sendEmail({
    to: user.email,
    subject: "Reset your SkillConnect password",
    title: "Password reset",
    body: "Someone (hopefully you) asked to reset your password. The link expires in 30 minutes. If this wasn't you, ignore this email.",
    cta: { label: "Choose a new password", url: `${env.CLIENT_URL}/reset-password?token=${token}` },
  });

module.exports = { sendEmail, sendVerificationEmail, sendPasswordResetEmail, isEmailConfigured };

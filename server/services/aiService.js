const { env } = require("../config/env");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

const isAIConfigured = () => Boolean(env.GEMINI_API_KEY);

// Calls the Gemini generateContent REST endpoint. The API key never leaves the server.
async function generate({ system, prompt, json = false, maxOutputTokens = 1500, timeoutMs = 25000 }) {
  if (!isAIConfigured()) throw new AppError("AI is not configured on this server.", 503);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: system ? { parts: [{ text: system }] } : undefined,
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens,
            ...(json ? { responseMimeType: "application/json" } : {}),
          },
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      logger.warn(`Gemini error ${res.status}: ${data.error ? data.error.message : "unknown"}`);
      throw new AppError("The AI service is unavailable right now. Try again later.", 503);
    }
    const text = (data.candidates || [])[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    if (!text) throw new AppError("The AI service returned an empty answer.", 502);
    return text;
  } catch (error) {
    if (error instanceof AppError) throw error;
    logger.warn(`Gemini request failed: ${error.message}`);
    throw new AppError("The AI service is unavailable right now. Try again later.", 503);
  } finally {
    clearTimeout(timer);
  }
}

const parseJson = (text) => {
  const cleaned = String(text).replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
};

module.exports = { generate, parseJson, isAIConfigured };

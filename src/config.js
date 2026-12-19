// Environment configuration. No secrets are required to run Sapa:
// GEMINI_API_KEY is optional (free-form fallback only) and Twilio
// credentials are never needed by this server — Twilio calls us.
export function loadConfig(env = process.env) {
  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 0 || port > 65535)
    throw new Error(`Invalid PORT: ${env.PORT}`);
  const publicWssUrl = env.PUBLIC_WSS_URL || `wss://localhost:${port}/relay`;
  let parsed;
  try { parsed = new URL(publicWssUrl); } catch { throw new Error(`Invalid PUBLIC_WSS_URL: ${publicWssUrl}`); }
  if (!["ws:", "wss:"].includes(parsed.protocol))
    throw new Error("PUBLIC_WSS_URL must start with ws:// or wss://");
  return {
    port,
    publicWssUrl,
    geminiApiKey: env.GEMINI_API_KEY || null,
    geminiModel: env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    mockMode: env.MOCK_MODE === "1" || env.MOCK_MODE === "true",
  };
}

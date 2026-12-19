// Sapa server: Twilio Conversation Relay WebSocket + TwiML webhook.
// Zero hard dependencies for the core; `ws` is used when installed.
// Optional Gemini free-tier fallback via GEMINI_API_KEY env (user's own key).
import http from "node:http";
import { newSession, respond, fallbackReply, greeting, BUSINESS } from "./agent.js";
import { loadConfig } from "./config.js";

export const config = loadConfig();
const PORT = config.port;
const PUBLIC_WSS = config.publicWssUrl;

export function twiml(publicWssUrl = PUBLIC_WSS) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay url="${publicWssUrl}" welcomeGreeting="${greeting("en")}"
      language="en-US" interruptible="any" dtmfDetection="true"
      hints="geprek,sate,Warung Sapa,reservasi" />
  </Connect>
</Response>`;
}

async function llmFallback(session, utterance) {
  const key = config.geminiApiKey;
  if (!key) return null;
  try {
    const model = config.geminiModel;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: `You are Sapa, phone receptionist for ${BUSINESS.name} in Bandung. Reply in the caller's language (English or Indonesian), max 2 short spoken sentences. Only discuss bookings, food orders, hours, menu, directions. Never invent prices.` }] },
          contents: [{ parts: [{ text: utterance }] }],
        }),
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!res.ok) return null;
    const j = await res.json();
    return j?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("")?.trim() || null;
  } catch { return null; }
}

export async function handleMessage(session, msg) {
  switch (msg.type) {
    case "setup":
      session.from = msg.from || "";
      session.callSid = msg.callSid || "";
      return [];
    case "prompt": {
      if (msg.last === false) return [];
      const { reply } = respond(session, msg.voicePrompt || "");
      const text = reply || (await llmFallback(session, msg.voicePrompt || "")) || fallbackReply(session);
      // Stream sentence-by-sentence so TTS starts fast; last:true ends turn.
      const parts = text.match(/[^.!?]+[.!?]+/g) || [text];
      return parts.map((p, i) => ({ type: "text", token: p.trim() + " ", last: i === parts.length - 1 }));
    }
    case "interrupt":
      return []; // caller barged in; next prompt drives the turn
    case "dtmf":
      if (msg.digit === "0") {
        const { reply } = respond(session, "human");
        return [{ type: "text", token: reply, last: true }];
      }
      return [];
    case "error":
      console.error("relay error", msg.description || msg);
      return [];
    default:
      return [];
  }
}

// In-memory sessions for the local mock endpoint (judges, no Twilio needed).
const mockSessions = new Map();
export function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/voice" || url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/xml" });
      res.end(twiml());
    } else if (url.pathname === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, service: "sapa", version: "0.1.0", mockMode: config.mockMode, llmFallback: Boolean(config.geminiApiKey) }));
    } else if (url.pathname === "/mock/chat" && req.method === "POST") {
      // Local mock mode: exercise the exact conversation logic a phone
      // caller hits, without a Twilio account. Body: {"session":"a","text":"..."}
      let body = "";
      req.on("data", (c) => { body += c; if (body.length > 8192) req.destroy(); });
      req.on("end", () => {
        let parsed; try { parsed = JSON.parse(body || "{}"); } catch { res.writeHead(400); return res.end('{"error":"invalid json"}'); }
        const id = String(parsed.session || "default");
        if (!mockSessions.has(id)) mockSessions.set(id, newSession());
        const session = mockSessions.get(id);
        const r = respond(session, String(parsed.text || ""));
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ reply: r.reply || fallbackReply(session), action: r.action || null, lang: session.lang, done: session.done }));
      });
    } else { res.writeHead(404); res.end(); }
  });
}
const server = createServer();
export { server };

// Graceful shutdown: stop accepting, close relay sockets, then exit.
export function shutdown(wss, srv = server) {
  return new Promise((resolve) => {
    for (const client of wss?.clients ?? []) client.close(1001, "server shutting down");
    wss?.close();
    srv.close(() => resolve());
    setTimeout(resolve, 5000).unref();
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let WebSocketServer;
  try { ({ WebSocketServer } = await import("ws")); }
  catch { console.error("Install deps first: npm install"); process.exit(1); }
  const wss = new WebSocketServer({ server, path: "/relay" });
  wss.on("connection", (ws) => {
    const session = newSession();
    ws.on("message", async (raw) => {
      let msg; try { msg = JSON.parse(raw); } catch { return; }
      for (const out of await handleMessage(session, msg)) ws.send(JSON.stringify(out));
    });
  });
  server.listen(PORT, () => console.log(`Sapa listening on :${PORT} (TwiML /voice, relay /relay, health /health, mock POST /mock/chat)`));
  for (const sig of ["SIGTERM", "SIGINT"])
    process.on(sig, async () => { console.log(`${sig} received, shutting down`); await shutdown(wss); process.exit(0); });
}

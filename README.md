# Sapa — AI Phone Receptionist for Indonesian SMEs

**Track 1: The Voice AI Agent** · Twilio Voice AI Hackathon

Millions of Indonesian small businesses (warung, clinics, salons, workshops)
lose customers because nobody picks up the phone. **Sapa** ("greeting" in
Indonesian) is a bilingual English/Indonesian voice receptionist that answers
real phone calls via **Twilio Conversation Relay**, and actually *does work*:

- 📅 **Books tables** — name, party size, day/time, confirmed out loud
- 🍗 **Takes food orders** — menu-aware, quantity, total in rupiah, pickup time
- ❓ **Answers FAQs** — opening hours, address, menu & prices
- 🙋 **Hands off to a human** — say "human" or press `0` (DTMF)
- 🌏 **Switches language mid-call** — caller speaks Indonesian, Sapa replies
  in Indonesian; English likewise

## Quickstart — no Twilio account needed (judges start here)

The full conversation logic runs locally in **mock mode**. No phone number,
no API key, no account:

```bash
npm install
npm test          # 13 tests: EN/ID flows, relay protocol, health, config
npm run demo      # scripted call: EN booking → ID order → handoff
npm run mock      # chat with Sapa interactively in your terminal
```

Try it: `Hi, I'd like to book a table` … then switch mid-chat with
`Halo, saya mau pesan ayam geprek` and watch Sapa switch language.

Or over HTTP (same logic a phone caller hits):

```bash
npm start
curl localhost:8080/health
curl -X POST localhost:8080/mock/chat \
  -H 'content-type: application/json' \
  -d '{"session":"demo","text":"Hi, I would like to book a table"}'
```

## Run it for real phone calls

### Option A — Docker (one command)

```bash
cp .env.example .env        # set PUBLIC_WSS_URL=wss://your-host/relay
docker compose up --build
```

### Option B — Node directly

```bash
npm install
PUBLIC_WSS_URL=wss://your-host/relay npm start
```

The server exposes:

| Route | Purpose |
|---|---|
| `GET/POST /voice` | TwiML webhook — point your Twilio number here |
| `WS /relay` | Conversation Relay WebSocket (prompts in, TTS tokens out) |
| `GET /health` | Liveness + config summary (used by Docker HEALTHCHECK) |
| `POST /mock/chat` | Local mock conversation, no Twilio needed |

Configuration is env-only (see `.env.example`): `PORT`,
`PUBLIC_WSS_URL`, optional `GEMINI_API_KEY`/`GEMINI_MODEL` for the
free-form LLM fallback, `MOCK_MODE`. **No secrets are required** — Twilio
credentials never touch this server; Twilio calls us. The process handles
`SIGTERM`/`SIGINT` gracefully (closes relay sockets, drains HTTP).

### Conversation Relay setup (once you have a Twilio number)

1. Deploy this server somewhere with a public HTTPS/WSS endpoint
   (Fly.io, Render, a VPS — anything that terminates TLS). Set
   `PUBLIC_WSS_URL=wss://<your-host>/relay`.
2. In the Twilio Console, buy/choose a Voice-capable phone number.
3. On that number, set **Voice → A call comes in → Webhook**:
   `https://<your-host>/voice` (HTTP POST).
4. Call the number. Twilio fetches the TwiML, opens the Conversation
   Relay WebSocket to `/relay`, speaks the welcome greeting, and streams
   caller prompts to Sapa; Sapa streams back sentence-sized text tokens
   (`last:true` ends each turn) for TTS.
5. Local development: expose your machine with a tunnel
   (e.g. `ngrok http 8080`), then use the tunnel host in steps 1 and 3.

> Hackathon note: the live demo number must stay up through judging
> (ends 16 Feb 2027). Keep the deployment and number funded until then.

## Why this design

- **Deterministic core, LLM fallback.** Booking/order flows are a tested
  state machine (never hallucinates a price or a booking), while free-form
  questions can fall back to an LLM (Gemini free tier) with strict
  guardrails. Fully functional with no API key.
- **Barge-in friendly.** `interruptible="any"`, sentence-streamed TTS
  tokens with `last:true` turn endings, DTMF detection, speech hints for
  local terms ("geprek", "reservasi").
- **Cheap to run.** Conversation Relay handles STT/TTS; the brain is a
  tiny Node service (one dependency: `ws`) that runs anywhere.

## Project layout

```
src/agent.js    bilingual conversation core (state machine, pure + tested)
src/server.js   TwiML webhook + Conversation Relay WS + health + mock API
src/config.js   env config with validation (no required secrets)
src/mock.js     terminal mock mode (interactive + scripted demo)
test/           13 tests (node --test)
DEMO.md         <3 min English demo-video script, exact call flow
SUBMISSION.md   Devpost submission draft
Dockerfile / docker-compose.yml / .env.example
```

## Demo & submission

- Demo script (booking in English, order in Indonesian, language switch,
  barge-in, human handoff): [DEMO.md](DEMO.md)
- Devpost draft: [SUBMISSION.md](SUBMISSION.md)

## Status

Core agent + Relay server + tests + deploy packaging built Dec 2026.
Pending (account-side): Devpost registration, Twilio trial/promo credit,
phone-number purchase, public deploy, live-call test, demo video.
Submission deadline 26 Jan 2027 08:00 WIB; number stays live through
judging (16 Feb 2027).

## License

MIT — see [LICENSE](LICENSE).

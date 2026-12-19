# Devpost Submission Draft — Sapa

## Title
Sapa — AI Phone Receptionist for Indonesian SMEs

## Tagline
A bilingual English/Indonesian voice agent on Twilio Conversation Relay
that answers real phone calls, books tables, and takes food orders — so
small businesses never miss a customer again.

## Inspiration
In Indonesia, small businesses — warung food stalls, clinics, salons,
workshops — live and die by the phone. The owner is cooking, cutting
hair, or under a car; the phone rings out, and that customer calls the
next place instead. Hiring a receptionist is out of reach, and chatbots
don't help customers who simply call. "Sapa" means "greeting" in
Indonesian: we wanted every small business to be able to greet every
caller, in whichever language they speak — English or Indonesian, even
switching mid-call.

## What it does
Sapa answers a real phone number via Twilio Conversation Relay and
actually completes work, not just small talk:
- **Books tables** — collects name, party size, and day/time, then
  confirms the booking out loud.
- **Takes food orders** — menu-aware, asks quantity, computes the total
  in rupiah, and gives a pickup time.
- **Answers FAQs** — opening hours, address, menu and prices.
- **Switches language mid-call** — speak Indonesian and Sapa replies in
  Indonesian; English likewise, detected per utterance.
- **Hands off to a human** — say "human" (or "orang asli"), or press
  `0` (DTMF), at any point.
- **Barge-in friendly** — callers can interrupt at any time
  (`interruptible="any"`), and replies stream sentence-by-sentence so
  speech starts fast.

## How we built it
- **Twilio Conversation Relay** handles the hard telephony parts:
  speech-to-text, text-to-speech, interruption and DTMF detection. Our
  server returns TwiML from a `/voice` webhook that connects the call
  to a WebSocket relay endpoint, then exchanges `prompt`/`text` tokens
  with `last:true` turn endings.
- **Deterministic core first.** Booking and order flows are a tested
  state machine in plain Node.js (zero framework, one dependency: `ws`).
  Prices, totals, and confirmations are computed, never generated — so
  Sapa cannot hallucinate a price or invent a booking. Speech hints
  (e.g. "geprek", "reservasi") improve recognition of local terms.
- **Optional LLM fallback.** Free-form questions outside the flows can
  fall back to Gemini's free tier behind a strict system prompt (reply
  in the caller's language, max two short spoken sentences, never invent
  prices). The agent is fully functional with no API key at all.
- **Judge-friendly packaging.** One-command Docker deploy, a `/health`
  endpoint, graceful shutdown, and a local **mock mode** (terminal chat
  + `POST /mock/chat`) that exercises the exact conversation logic with
  no Twilio account, so anyone can test it in a minute. 13 automated
  tests cover both languages, the relay protocol, DTMF handoff, health,
  and configuration.

## Challenges we ran into
- **Reliability vs. flexibility.** A pure-LLM receptionist sounds smart
  but can quote wrong prices or "confirm" bookings that don't exist —
  fatal for a real business. We inverted the usual design: a
  deterministic, unit-tested state machine owns every transaction, and
  the LLM only handles open-ended chatter with guardrails.
- **Bilingual code-switching.** Indonesian callers mix languages freely
  ("booking meja untuk empat orang"). Per-utterance language detection
  with a curated Indonesian vocabulary keeps replies in the caller's
  language without a language menu or a "press 1 for English" wall.
- **Conversational latency and turn-taking.** Streaming TTS tokens
  sentence-by-sentence, honoring barge-in interrupts, and supporting
  DTMF `0` for callers who'd rather press a key than argue with a robot.
- **Designing for near-zero budget.** The whole brain is a tiny Node
  service that runs anywhere for pennies — a hard requirement if the
  target users are street-side food stalls.

## Accomplishments that we're proud of
- A complete bilingual booking **and** ordering flow over a real phone
  call, with mid-call language switching — no app, no form, no menu tree.
- Transactional safety by construction: every price and confirmation is
  computed by tested code, with 13/13 tests green and a mock mode that
  lets judges verify behavior without telephony.
- Production-shaped packaging from day one: Docker + compose, health
  checks, graceful shutdown, env-based config with validation, MIT
  license, and a one-command quickstart.

## What's next
- SMS confirmations for bookings/orders (the agent already promises
  them in its script) and a simple owner dashboard / WhatsApp summary.
- Per-business configuration: any warung, clinic, or salon loads its own
  menu, hours, and services from a config file — then a hosted version
  so owners just point a number at Sapa.
- More Indonesian regional-language support and richer flows
  (appointment rescheduling, delivery orders, payment links).
- Call analytics: missed-intent reports so owners see what callers asked
  for that Sapa couldn't yet do.

## Built with
twilio, twilio-conversation-relay, twilio-voice, node.js, javascript,
websockets, ws, docker, gemini (optional fallback)

## Links (fill in at submission)
- Repo: https://github.com/kalong1998/sapa-voice-agent
- Demo video (<3 min, English): _TODO YouTube URL_
- Live phone number (through judging, ends 16 Feb 2027): _TODO number_

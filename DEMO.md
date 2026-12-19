# Sapa — Demo Video Script (< 3 minutes, English narration)

**Format:** screen recording with a real phone call on speaker (or the
terminal mock as B-roll). Judges must hear the actual call. Target 2:30.
Record in English; the Indonesian segment is spoken to Sapa, narration
stays English. Keep the phone number visible on screen in the intro —
judges will call it during judging (number stays live through 16 Feb 2027).

---

### 0:00–0:20 — Hook (narration over title card / warung photo)
> "In Indonesia, millions of small businesses run on the phone — and lose
> customers every time nobody picks up. This is Sapa, an AI receptionist
> that answers real calls in English and Indonesian, and actually does
> the work. Let me call it."

*On screen: title, phone number, "call it yourself". Dial.*

### 0:20–1:05 — Booking, in English (live call)
- **Sapa:** "Hello, thanks for calling Warung Sapa. I can book a table,
  take a food order, or answer questions. How can I help?"
- **You:** "Hi, I'd like to book a table."
- **Sapa:** "Great — may I have your name for the booking?"
- **You:** "My name is Budi."
- **Sapa:** "For how many people?"
- **You:** "Four people."
- **Sapa:** "What day and time?"
- **You:** "Tomorrow at seven PM."
- **Sapa:** "Booked for Budi, party of 4, tomorrow at seven PM. We'll
  text you a confirmation. Anything else?"

*Narration (quiet, over the tail):* "A complete booking — name, party
size, time — confirmed out loud. No app, no form, just a phone call."

### 1:05–1:45 — Language switch + order, in Indonesian (same call)
- **You:** "Halo, saya mau pesan ayam geprek." *(Hello, I'd like to order
  ayam geprek.)*
- **Sapa:** "Berapa porsi?" *(How many portions?)*
- **You:** "Dua porsi." *(Two portions.)*
- **Sapa:** "Pesanan tercatat: 2 Nasi Ayam Geprek, total 36 ribu rupiah.
  Siap diambil dalam 15 menit. Ada lagi?" *(Order noted: 2 × Nasi Ayam
  Geprek, total 36 thousand rupiah. Ready for pickup in 15 minutes.)*

*Narration:* "Mid-call, I switch to Indonesian — Sapa switches with me.
It knows the menu, computes the total in rupiah, and gives a pickup
time. Prices come from a tested state machine, so it can never
hallucinate a price or invent a booking."

### 1:45–2:05 — Barge-in + human handoff (same call)
- **You:** "What are your opening—" *(interrupt Sapa mid-sentence while
  it answers)* "actually, can I talk to a human?"
- **Sapa:** "Of course — I'll pass you to a human teammate. Please hold
  a moment."
- *Also show pressing `0` on the keypad as the DTMF alternative.*

*Narration:* "Callers can barge in at any time, and a human is always
one word — or one keypress — away."

### 2:05–2:30 — How it works + close (architecture diagram on screen)
> "Under the hood: Twilio Conversation Relay streams the call over a
> WebSocket to a tiny Node service. A deterministic, fully tested core
> handles bookings and orders; an optional LLM fallback covers free-form
> questions with strict guardrails. It deploys with one Docker command
> and costs almost nothing to run — which is exactly what a small
> warung, clinic, or salon needs. Sapa: never miss a customer again."

*On screen: diagram (Phone → Twilio Conversation Relay → Sapa server →
booking/order), repo URL, phone number again.*

---

**Pre-flight checklist**
- [ ] Live number answers and completes both flows end-to-end (test call)
- [ ] Quiet room, phone on speaker close to mic; captions burned in
- [ ] Total runtime < 3:00; upload to YouTube (public or unlisted per rules)
- [ ] No real customer data, keys, or account screens in frame
- [ ] Fallback B-roll ready: `npm run demo` terminal run of the same script

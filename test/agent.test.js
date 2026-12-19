import { test } from "node:test";
import assert from "node:assert/strict";
import { newSession, respond, detectLang } from "../src/agent.js";
import { handleMessage, twiml } from "../src/server.js";

test("english booking flow completes", () => {
  const s = newSession();
  assert.match(respond(s, "Hi, I'd like to book a table").reply, /name/i);
  respond(s, "My name is Budi");
  respond(s, "four people");
  const r = respond(s, "tomorrow at seven PM");
  assert.equal(r.action, "booking");
  assert.equal(r.booking.party, 4);
  assert.match(r.reply, /Budi/);
});

test("indonesian order flow completes with total", () => {
  const s = newSession();
  respond(s, "Halo, saya mau pesan makanan");
  respond(s, "ayam geprek");
  const r = respond(s, "dua porsi");
  assert.equal(r.action, "order");
  assert.equal(r.order.total, 36000);
  assert.match(r.reply, /Pesanan tercatat/);
});

test("language detection switches to Indonesian", () => {
  assert.equal(detectLang("jam berapa buka?"), "id");
  assert.equal(detectLang("what time do you open?"), "en");
});

test("faq intents", () => {
  const s = newSession();
  assert.match(respond(s, "what are your opening hours?").reply, /9 AM/);
  assert.match(respond(s, "where are you located?").reply, /Bandung/);
  assert.match(respond(s, "show me the menu").reply, /Geprek/);
});

test("human handoff", () => {
  const s = newSession();
  assert.equal(respond(s, "can I talk to a human?").action, "handoff");
});

test("relay protocol: prompt -> text tokens with last flag", async () => {
  const s = newSession();
  await handleMessage(s, { type: "setup", callSid: "CA1", from: "+123" });
  const out = await handleMessage(s, { type: "prompt", voicePrompt: "hello", last: true });
  assert.ok(out.length >= 1);
  assert.equal(out[out.length - 1].last, true);
  assert.ok(out.every((m) => m.type === "text"));
});

test("dtmf 0 reaches a human", async () => {
  const s = newSession();
  const out = await handleMessage(s, { type: "dtmf", digit: "0" });
  assert.match(out[0].token, /human/i);
});

test("twiml contains ConversationRelay", () => {
  assert.match(twiml(), /ConversationRelay/);
  assert.match(twiml(), /wss:\/\//);
});

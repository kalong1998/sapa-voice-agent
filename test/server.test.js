import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, shutdown } from "../src/server.js";
import { loadConfig } from "../src/config.js";

async function withServer(fn) {
  const srv = createServer();
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try { await fn(base); } finally { await shutdown(null, srv); }
}

test("health endpoint responds ok", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(j.service, "sapa");
  });
});

test("mock chat runs booking flow without Twilio", async () => {
  await withServer(async (base) => {
    const chat = async (text) => (await fetch(`${base}/mock/chat`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ session: "t1", text }),
    })).json();
    assert.match((await chat("Hi, I'd like to book a table")).reply, /name/i);
    await chat("My name is Budi");
    await chat("four people");
    const done = await chat("tomorrow at seven PM");
    assert.equal(done.action, "booking");
    assert.equal(done.done[0].party, 4);
  });
});

test("mock chat switches to Indonesian for orders", async () => {
  await withServer(async (base) => {
    const chat = async (text) => (await fetch(`${base}/mock/chat`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ session: "t2", text }),
    })).json();
    await chat("Halo, saya mau pesan ayam geprek");
    const done = await chat("dua porsi");
    assert.equal(done.action, "order");
    assert.equal(done.lang, "id");
    assert.equal(done.done[0].total, 36000);
  });
});

test("env config: defaults, overrides, validation", () => {
  const d = loadConfig({});
  assert.equal(d.port, 8080);
  assert.match(d.publicWssUrl, /^wss:\/\//);
  assert.equal(d.geminiApiKey, null);
  const c = loadConfig({ PORT: "9000", PUBLIC_WSS_URL: "wss://x.example/relay", MOCK_MODE: "1" });
  assert.equal(c.port, 9000);
  assert.equal(c.mockMode, true);
  assert.throws(() => loadConfig({ PORT: "nope" }), /Invalid PORT/);
  assert.throws(() => loadConfig({ PUBLIC_WSS_URL: "https://x.example/relay" }), /ws:\/\//);
  assert.throws(() => loadConfig({ PUBLIC_WSS_URL: "not a url" }), /Invalid PUBLIC_WSS_URL/);
});

test("unknown route 404s", async () => {
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/nope`)).status, 404);
  });
});

// Sapa — bilingual (EN/ID) AI receptionist core. Deterministic state machine
// first (demo-reliable, zero cost), optional Gemini free-tier fallback for
// free-form questions. No caller data leaves the process except to the
// optional LLM, and only the utterance text.

export const BUSINESS = {
  name: "Warung Sapa",
  hours: { en: "every day, 9 AM to 9 PM", id: "setiap hari, jam 9 pagi sampai 9 malam" },
  address: { en: "12 Asia Afrika Street, Bandung", id: "Jalan Asia Afrika nomor 12, Bandung" },
  menu: [
    { name: "Nasi Ayam Geprek", price: 18000, aliases: ["geprek", "ayam geprek"] },
    { name: "Mie Goreng Spesial", price: 20000, aliases: ["mie goreng", "mie"] },
    { name: "Sate Ayam", price: 25000, aliases: ["sate"] },
    { name: "Es Teh Manis", price: 5000, aliases: ["es teh", "teh"] },
    { name: "Kopi Tubruk", price: 10000, aliases: ["kopi"] },
  ],
};

const ID_WORDS = /\b(saya|mau|pesan|booking|reservasi|jam|berapa|harga|menu|buka|tutup|alamat|di mana|tolong|terima kasih|halo|selamat|untuk|orang|besok|hari ini|malam|siang|pagi|nama|atas nama|ya|tidak|bisa|ada|porsi|satu|dua|tiga|empat|lima|enam|tujuh|delapan)\b/i;

export function detectLang(text, prev = "en") {
  if (!text) return prev;
  return ID_WORDS.test(text) ? "id" : "en";
}

const T = {
  greet: {
    en: "Hello, thanks for calling Warung Sapa. I can book a table, take a food order, or answer questions. How can I help?",
    id: "Halo, terima kasih sudah menelepon Warung Sapa. Saya bisa bantu reservasi meja, pesan makanan, atau jawab pertanyaan. Ada yang bisa saya bantu?",
  },
  hours: { en: `We're open ${BUSINESS.hours.en}.`, id: `Kami buka ${BUSINESS.hours.id}.` },
  address: { en: `You'll find us at ${BUSINESS.address.en}.`, id: `Alamat kami di ${BUSINESS.address.id}.` },
  menu: {
    en: "Our favorites: " + BUSINESS.menu.map((m) => `${m.name}, ${m.price / 1000} thousand rupiah`).join("; ") + ".",
    id: "Menu favorit kami: " + BUSINESS.menu.map((m) => `${m.name}, ${m.price / 1000} ribu rupiah`).join("; ") + ".",
  },
  askName: { en: "Great — may I have your name for the booking?", id: "Siap — boleh tahu nama untuk reservasinya?" },
  askParty: { en: "For how many people?", id: "Untuk berapa orang?" },
  askTime: { en: "What day and time?", id: "Hari dan jam berapa?" },
  askItem: { en: "What would you like to order? I can read the menu if you like.", id: "Mau pesan apa? Saya bisa bacakan menunya kalau mau." },
  askQty: { en: "How many portions?", id: "Berapa porsi?" },
  handoff: {
    en: "Of course — I'll pass you to a human teammate. Please hold a moment.",
    id: "Baik — saya sambungkan ke rekan manusia kami. Mohon tunggu sebentar.",
  },
  fallback: {
    en: "I can help with bookings, food orders, opening hours, our menu, and directions. Which would you like?",
    id: "Saya bisa bantu reservasi, pesan makanan, jam buka, menu, dan alamat. Mau yang mana?",
  },
  goodbye: { en: "Thank you for calling Warung Sapa. See you soon!", id: "Terima kasih sudah menelepon Warung Sapa. Sampai jumpa!" },
};

export function newSession(from = "") {
  return { from, lang: "en", flow: null, step: null, data: {}, done: [] };
}

function parseParty(text) {
  const m = text.match(/\b(\d{1,2})\b/);
  if (m) return Number(m[1]);
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8 };
  for (const [w, n] of Object.entries(words)) if (new RegExp(`\\b${w}\\b`, "i").test(text)) return n;
  return null;
}

function findItem(text) {
  const t = text.toLowerCase();
  return BUSINESS.menu.find((m) => m.aliases.some((a) => t.includes(a))) || null;
}

// Returns { reply, action? } — action: "handoff" | "booking" | "order" | "end"
export function respond(session, utterance) {
  const text = (utterance || "").trim();
  session.lang = detectLang(text, session.lang);
  const L = session.lang;
  const t = text.toLowerCase();

  if (/\b(human|operator|real person|orang asli|manusia|staf|staff)\b/.test(t)) {
    session.done.push({ type: "handoff" });
    return { reply: T.handoff[L], action: "handoff" };
  }
  if (/\b(bye|goodbye|that's all|that is all|sudah|itu saja|makasih|terima kasih)\b/.test(t) && !session.flow) {
    return { reply: T.goodbye[L], action: "end" };
  }

  // In-flow steps
  if (session.flow === "booking") {
    if (session.step === "name") {
      session.data.name = text.replace(/^(my name is|nama saya|atas nama)\s+/i, "").trim();
      session.step = "party";
      return { reply: T.askParty[L] };
    }
    if (session.step === "party") {
      const n = parseParty(text);
      if (!n) return { reply: T.askParty[L] };
      session.data.party = n;
      session.step = "time";
      return { reply: T.askTime[L] };
    }
    if (session.step === "time") {
      session.data.time = text;
      const b = { type: "booking", ...session.data };
      session.done.push(b);
      session.flow = null; session.step = null; session.data = {};
      return {
        reply: L === "id"
          ? `Reservasi tercatat atas nama ${b.name}, ${b.party} orang, ${b.time}. Kami kirim konfirmasi lewat SMS. Ada lagi?`
          : `Booked for ${b.name}, party of ${b.party}, ${b.time}. We'll text you a confirmation. Anything else?`,
        action: "booking", booking: b,
      };
    }
  }
  if (session.flow === "order") {
    if (session.step === "item") {
      const item = findItem(text);
      if (!item) return { reply: T.menu[L] + " " + T.askItem[L] };
      session.data.item = item;
      session.step = "qty";
      return { reply: T.askQty[L] };
    }
    if (session.step === "qty") {
      const n = parseParty(text) || 1;
      const { item } = session.data;
      const total = item.price * n;
      const o = { type: "order", item: item.name, qty: n, total };
      session.done.push(o);
      session.flow = null; session.step = null; session.data = {};
      return {
        reply: L === "id"
          ? `Pesanan tercatat: ${n} ${item.name}, total ${total / 1000} ribu rupiah. Siap diambil dalam 15 menit. Ada lagi?`
          : `Order noted: ${n} × ${item.name}, total ${total / 1000} thousand rupiah. Ready for pickup in 15 minutes. Anything else?`,
        action: "order", order: o,
      };
    }
  }

  // Intent routing
  if (/\b(book|booking|reserve|reservation|table|reservasi|meja)\b/.test(t)) {
    session.flow = "booking"; session.step = "name"; session.data = {};
    return { reply: T.askName[L] };
  }
  if (/\b(order|pesan|takeaway|take away|pickup|bungkus)\b/.test(t)) {
    const item = findItem(text);
    session.flow = "order"; session.data = {};
    if (item) { session.data.item = item; session.step = "qty"; return { reply: T.askQty[L] }; }
    session.step = "item";
    return { reply: T.askItem[L] };
  }
  if (/\b(hours?|open|close|buka|tutup|jam berapa)\b/.test(t)) return { reply: T.hours[L] };
  if (/\b(where|address|location|alamat|di mana|lokasi)\b/.test(t)) return { reply: T.address[L] };
  if (/\b(menu|price|harga|makan|food|dish)\b/.test(t)) return { reply: T.menu[L] };
  if (/\b(hello|hi|hey|halo|selamat)\b/.test(t)) return { reply: T.greet[L] };
  return { reply: null }; // caller may try LLM, else fallback
}

export function fallbackReply(session) {
  return T.fallback[session.lang];
}
export function greeting(lang = "en") {
  return T.greet[lang];
}

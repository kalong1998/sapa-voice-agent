// Local mock mode — talk to Sapa in your terminal, no Twilio account,
// no phone number, no API key. Usage:
//   npm run mock            interactive chat (type "quit" to exit)
//   npm run mock -- --demo  scripted EN booking + ID order + handoff
import readline from "node:readline";
import { newSession, respond, fallbackReply, greeting } from "./agent.js";

const session = newSession();
function say(text) {
  console.log(`You : ${text}`);
  const r = respond(session, text);
  console.log(`Sapa: ${r.reply || fallbackReply(session)}${r.action ? `  [${r.action}]` : ""}`);
}
console.log(`Sapa: ${greeting("en")}`);
if (process.argv.includes("--demo")) {
  for (const line of [
    "Hi, I'd like to book a table",
    "My name is Budi",
    "four people",
    "tomorrow at seven PM",
    "Halo, saya mau pesan ayam geprek",
    "dua porsi",
    "jam berapa buka?",
    "can I talk to a human?",
  ]) say(line);
  console.log("\nCompleted actions:", JSON.stringify(session.done));
} else {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "You : " });
  rl.prompt();
  rl.on("line", (line) => {
    if (/^(quit|exit)$/i.test(line.trim())) return rl.close();
    const r = respond(session, line);
    console.log(`Sapa: ${r.reply || fallbackReply(session)}${r.action ? `  [${r.action}]` : ""}`);
    rl.prompt();
  });
}

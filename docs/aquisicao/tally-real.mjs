// Envio REAL do formulário Tally Bz5ERA dentro de /demonstracao. O hit de conversão do Google é
// registrado; com BASE local ele é abortado, com BASE de produção (POST_PUBLISH=1) ele segue para o Google.
// Uso: node tally-real.mjs <base-url> <pasta-prints>
import { chromium } from "playwright";
const BASE = process.argv[2], SHOTS = process.argv[3];
const LIVE = process.env.POST_PUBLISH === "1";
const browser = await chromium.launch({ executablePath: process.env.CHROME_EXE });
const context = await browser.newContext({ locale: "pt-BR" });
await context.addInitScript(() => { try { localStorage.setItem("nuvix_cookie_consent", "accepted"); } catch {} });
const conv = [], responses = [];
if (!LIVE) await context.route(/googleadservices\.com|google\.com\/(pagead|ccm)|doubleclick\.net/, r => { conv.push(r.request().url()); return r.abort(); });
else {
  context.on("request", r => { if (/googleadservices\.com\/pagead\/conversion|google\.com\/(pagead|ccm)/.test(r.url())) conv.push(r.url()); });
  context.on("response", r => { if (/googleadservices\.com\/pagead\/conversion/.test(r.url()) && r.url().includes("en=conversion")) responses.push(r.status()); });
}
const page = await context.newPage();
const msgs = [];
await page.exposeFunction("__tallyMsg", m => msgs.push(m));
await page.addInitScript(() => window.addEventListener("message", e => { if (e.origin === "https://tally.so") window.__tallyMsg(typeof e.data === "string" ? e.data.slice(0, 200) : JSON.stringify(e.data).slice(0, 200)); }));
await page.goto(BASE + "/demonstracao", { waitUntil: "networkidle" });
const frame = page.frameLocator('iframe[title="Solicitação de demonstração"]');
const stamp = new Date().toISOString().slice(0, 16);
const inputs = frame.locator("input");
await inputs.first().waitFor({ timeout: 20000 });
// Ordem do formulário: Nome, Empresa, (Cargo), E-mail, WhatsApp
const labels = await frame.locator("input").evaluateAll(els => els.map(e => {
  const q = e.closest("[data-block-id], div")?.parentElement?.parentElement?.innerText || "";
  return (e.type + " " + q).toLowerCase().slice(0, 80);
}));
const n = await inputs.count();
for (let i = 0; i < n; i++) {
  const t = await inputs.nth(i).getAttribute("type");
  const l = labels[i];
  let v = "TESTE AUTOMATIZADO NUVIX - ignorar";
  if (t === "tel") v = "11999990000";
  else if (t === "email" || l.includes("mail")) v = "teste-automatizado@nuvixhub.com.br";
  else if (l.includes("empresa")) v = "TESTE AUTOMATIZADO (ignorar)";
  else if (l.includes("cargo")) v = "Teste";
  await inputs.nth(i).fill(v);
}
await frame.getByRole("button", { name: /Solicitar Demonstração/i }).click();
await page.waitForTimeout(8000);
await page.screenshot({ path: `${SHOTS}/tally-real-enviado${LIVE ? "-producao" : ""}.png`, fullPage: true });
const submitted = msgs.filter(m => m.includes("Tally.FormSubmitted"));
const demo = conv.filter(u => u.includes("WarvCKvLtswdEL2p8opF") || decodeURIComponent(u).includes("WarvCKvLtswdEL2p8opF"));
const demoMain = demo.filter(u => /googleadservices\.com\/pagead\/conversion\//.test(u));
for (const u of demo) console.log("   hit: " + new URL(u).host + new URL(u).pathname);
console.log(`${submitted.length ? "PASS" : "FAIL"}  Tally real emitiu Tally.FormSubmitted para a página  | ${submitted[0] || msgs.slice(-3).join(" ; ")}`);
console.log(`${demoMain.length === 1 ? "PASS" : "FAIL"}  Conversão de demonstração registrada 1 vez (endpoint googleadservices) com AW-18544891069/WarvCKvLtswdEL2p8opF  | ${demoMain.length} conversão, ${demo.length} hit(s) no total ${demo[0]?.slice(0, 120) || ""}`);
if (LIVE) console.log(`${responses.length && responses.every(s => s < 400) ? "PASS" : "FAIL"}  Google respondeu ao hit de conversão  | status ${responses.join(",")}`);
console.log(`Envio marcado como: TESTE AUTOMATIZADO NUVIX - ignorar (${stamp} UTC)`);
await browser.close();
process.exit(submitted.length && demoMain.length === 1 ? 0 : 1);

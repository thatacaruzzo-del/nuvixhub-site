// E2E de aquisição: build local de produção + Chromium. Toda requisição para Google
// (gtag, conversões) é registrada; as de conversão são abortadas para não sujar a conta.
import { chromium } from "playwright";
import http from "node:http";
import { spawn } from "node:child_process";

const SITE = process.argv[2];
const SHOTS = process.argv[3];
const PORT = 3123, STUB = 54999;
const BASE = `http://localhost:${PORT}`;
const DEMO = "WarvCKvLtswdEL2p8opF", WHATS = "TesteWhats01", LEAD = "TesteLead01";
// MODE=piloto: build só com AW + rótulo de demonstração (WhatsApp e lead sem rótulo).
const PILOTO = process.env.MODE === "piloto";
console.log(`Modo: ${PILOTO ? "PILOTO (só demonstração)" : "COMPLETO (3 conversões)"}`);

// Stub do Supabase: 1ª chamada "created", depois "duplicate".
let rpcCalls = 0;
http.createServer((req, res) => {
  let b = ""; req.on("data", c => b += c); req.on("end", () => {
    rpcCalls++;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(rpcCalls === 1 ? "created" : "duplicate"));
  });
}).listen(STUB);

const env = { ...process.env, DIAGNOSTIC_INGEST_SECRET: "e2e-secret", DIAGNOSTIC_SUPABASE_KEY: "e2e", DIAGNOSTIC_SUPABASE_URL: `http://localhost:${STUB}` };
const server = spawn(process.execPath, [`${SITE}/node_modules/next/dist/bin/next`, "start", "-p", String(PORT)], { cwd: SITE, env, stdio: "ignore" });
for (let i = 0; i < 60; i++) { try { await fetch(BASE); break; } catch { await new Promise(r => setTimeout(r, 500)); } }

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  | " + detail : ""}`); };

const browser = await chromium.launch({ executablePath: process.env.CHROME_EXE });
async function ctx(consent) {
  const context = await browser.newContext({ locale: "pt-BR" });
  if (consent) await context.addInitScript(v => { try { localStorage.setItem("nuvix_cookie_consent", v); } catch {} }, consent);
  const hits = { gtagJs: [], conv: [] };
  await context.route(/^https:\/\/wa\.me\//, r => r.fulfill({ status: 200, body: "wa stub" }));
  await context.route(/googleadservices\.com|google\.com\/(pagead|ccm)|doubleclick\.net/, r => {
    hits.conv.push(r.request().url()); return r.abort();
  });
  context.on("request", r => { if (r.url().includes("googletagmanager.com/gtag/js")) hits.gtagJs.push(r.url()); });
  await context.route(/tally\.so\/embed\//, r => r.fulfill({ contentType: "text/html", body: `<!doctype html><button id=send onclick="
      parent.postMessage(JSON.stringify({event:'Tally.FormSubmitted',payload:{formId:'Bz5ERA'}}),'*');
      parent.postMessage(JSON.stringify({event:'Tally.FormSubmitted',payload:{formId:'Bz5ERA'}}),'*');">enviar</button>
      <button id=other onclick="parent.postMessage(JSON.stringify({event:'Tally.FormSubmitted',payload:{formId:'OUTRO'}}),'*')">outro</button>` }));
  const page = await context.newPage();
  page.on("pageerror", e => jsErrors.push(`${page.url()}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) jsErrors.push(`${page.url()}: ${m.text()}`); });
  return { context, hits, page };
}
const jsErrors = [];
const withLabel = (hits, label) => hits.conv.filter(u => u.includes(label) || decodeURIComponent(u).includes(label));
const settle = () => new Promise(r => setTimeout(r, 2500));

// Descobrir a chave real de consentimento.
const keySrc = await (await fetch(`${BASE}/`)).text();

// 1. Regressão: páginas respondem 200
for (const p of ["/", "/demonstracao", "/diagnostico", "/obrigado", "/privacidade", "/termos"]) {
  const r = await fetch(BASE + p); check(`HTTP 200 ${p}`, r.status === 200, String(r.status));
}
{ // Varredura de links internos de todas as páginas
  const seen = new Set(), bad = [];
  for (const p of ["/", "/demonstracao", "/diagnostico", "/obrigado", "/privacidade", "/termos"]) {
    const html = await (await fetch(BASE + p)).text();
    for (const [, h] of html.matchAll(/href="(\/[^"#]*)/g)) {
      if (seen.has(h) || h.startsWith("/_next")) continue; seen.add(h);
      const r = await fetch(BASE + h); if (r.status >= 400) bad.push(`${h} ${r.status}`);
    }
  }
  check(`Links internos sem erro (${seen.size} verificados)`, bad.length === 0, bad.join(", "));
}
const demoHtml = await (await fetch(BASE + "/demonstracao")).text();
check("/demonstracao tem title e canonical", demoHtml.includes("Demonstração gratuita do ERP | Nuvix Hub") && demoHtml.includes('rel="canonical" href="https://nuvixhub.com.br/demonstracao"'));
check("/demonstracao tem H1 com NF-e/NFC-e", /<h1>ERP com emissão de NF-e e NFC-e direta com a SEFAZ<\/h1>/.test(demoHtml));

// 2. Sem consentimento: nenhuma tag, nenhuma conversão
{
  const { context, hits, page } = await ctx(null);
  await page.goto(BASE + "/"); await settle();
  await page.locator('a[href^="https://wa.me/5511947460614"]').first().click(); await settle();
  check("Sem consentimento: gtag.js não carrega", hits.gtagJs.length === 0);
  check("Sem consentimento: clique no WhatsApp não gera conversão", hits.conv.length === 0, `${hits.conv.length} hits`);
  await context.close();
}
// 3. Recusado
{
  const { context, hits, page } = await ctx("rejected");
  await page.goto(BASE + "/demonstracao"); await settle();
  await page.frameLocator("iframe").locator("#send").click(); await settle();
  check("Cookies recusados: gtag.js não carrega e demo não converte", hits.gtagJs.length === 0 && hits.conv.length === 0);
  await context.close();
}
// 4. Aceito: home, CTAs, WhatsApp
{
  const { context, hits, page } = await ctx("accepted");
  await page.goto(BASE + "/"); await settle();
  check("Consentido: gtag.js carrega com AW-18544891069", hits.gtagJs.some(u => u.includes("id=AW-18544891069")), hits.gtagJs[0] || "");
  const hrefs = await page.$$eval("a", as => as.map(a => a.getAttribute("href")));
  check("Home: CTAs de demonstração apontam para /demonstracao", hrefs.includes("/demonstracao") && !hrefs.some(h => h?.startsWith("https://tally.so")));
  { const c = hits.conv.filter(u => u.includes("en=conversion")); check("Home: sem conversão só por abrir a página (só page_view)", c.length === 0, `${hits.conv.length} hits, ${c.length} conversões`); }
  await page.locator('a[href^="https://wa.me/5511947460614"]').first().click(); await settle();
  const w = withLabel(hits, WHATS);
  if (PILOTO) {
    const c = hits.conv.filter(u => u.includes("en=conversion"));
    check("PILOTO: clique no WhatsApp sem rótulo não envia conversão nem quebra o link", c.length === 0 && page.url().startsWith("https://wa.me/"), `${c.length} conversões, foi para ${page.url().slice(0, 40)}`);
  } else check("Clique no WhatsApp dispara conversão com rótulo do WhatsApp", w.length >= 1, w[0]?.slice(0, 160));
  check("Clique no WhatsApp NÃO dispara demo nem lead", withLabel(hits, DEMO).length === 0 && withLabel(hits, LEAD).length === 0);
  await context.close();
}
// 5. Demonstração (Tally)
{
  const { context, hits, page } = await ctx("accepted");
  await page.goto(BASE + "/demonstracao"); await settle();
  await page.screenshot({ path: `${SHOTS}/demonstracao.png`, fullPage: true });
  await page.frameLocator("iframe").locator("#other").click(); await settle();
  check("Tally de outro formulário não converte", withLabel(hits, DEMO).length === 0);
  await page.frameLocator("iframe").locator("#send").click(); await settle();
  const d = withLabel(hits, DEMO);
  check("Envio do Tally Bz5ERA dispara conversão AW-18544891069/WarvCKvLtswdEL2p8opF", d.length >= 1, d[0]?.slice(0, 160));
  const firstCount = hits.conv.length;
  await page.frameLocator("iframe").locator("#send").click(); await settle();
  check("Envio repetido não duplica conversão de demo", hits.conv.length === firstCount, `${firstCount} -> ${hits.conv.length}`);
  // Mensagem forjada pela própria página (origem errada) não converte
  const before = hits.conv.length;
  await page.evaluate(() => window.postMessage(JSON.stringify({ event: "Tally.FormSubmitted", payload: { formId: "Bz5ERA" } }), "*"));
  await settle();
  check("postMessage de origem diferente de tally.so é ignorado", hits.conv.length === before);
  await context.close();
}
// 6. Diagnóstico -> lead
async function runDiagnostic(label) {
  const { context, hits, page } = await ctx("accepted");
  await page.goto(BASE + "/diagnostico?utm_source=google&utm_medium=cpc&utm_campaign=e2e"); await settle();
  await page.getByRole("button", { name: "Começar diagnóstico gratuito" }).click();
  for (let i = 0; i < 20 && !(await page.locator('input[name="name"]').count()); i++) {
    await page.locator("section button[aria-pressed]").first().click();
  }
  await page.fill('input[name="name"]', "Teste E2E"); await page.fill('input[name="phone"]', "(11) 99999-0000");
  await page.check('input[name="consent"]');
  await new Promise(r => setTimeout(r, 2500));
  await page.getByRole("button", { name: "Ver meu diagnóstico" }).click(); await settle();
  const shown = await page.locator("text=Dificuldades e recomendações").count() + await page.locator("text=Como a Nuvixhub pode ajudar").count();
  if (label === 1) await page.screenshot({ path: `${SHOTS}/diagnostico-resultado.png`, fullPage: true });
  await context.close();
  return { hits, shown };
}
{
  const a = await runDiagnostic(1);
  check("Diagnóstico: resultado exibido após gravação", a.shown > 0);
  if (PILOTO) check("PILOTO: lead do diagnóstico grava e mostra resultado sem enviar conversão", a.shown > 0 && a.hits.conv.filter(u => u.includes("en=conversion")).length === 0);
  else check("Diagnóstico novo lead dispara conversão com rótulo de lead", withLabel(a.hits, LEAD).length >= 1, withLabel(a.hits, LEAD)[0]?.slice(0, 160));
  check("Diagnóstico não dispara rótulo de demo/WhatsApp", withLabel(a.hits, DEMO).length === 0 && withLabel(a.hits, WHATS).length === 0);
  const b = await runDiagnostic(2);
  check("Diagnóstico duplicado (mesmo contato) NÃO conta conversão", b.shown > 0 && withLabel(b.hits, LEAD).length === 0);
  check("Stub do banco recebeu exatamente 2 gravações", rpcCalls === 2, String(rpcCalls));
}
// 7. /obrigado sem conversão
{
  const { context, hits, page } = await ctx("accepted");
  await page.goto(BASE + "/obrigado"); await settle();
  check("/obrigado não dispara conversão do Google Ads", hits.conv.filter(u => u.includes("en=conversion")).length === 0, `${hits.conv.length} hits page_view, 0 conversão`);
  await context.close();
}
// 8. Mobile
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "pt-BR" });
  await context.route(/tally\.so/, r => r.fulfill({ contentType: "text/html", body: "<p>formulário</p>" }));
  const page = await context.newPage();
  await page.goto(BASE + "/demonstracao"); await settle();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check("Mobile 390px: /demonstracao sem rolagem horizontal", !overflow);
  await page.screenshot({ path: `${SHOTS}/demonstracao-mobile.png` });
  await context.close();
}

check("Nenhum erro de JavaScript em nenhuma página testada", jsErrors.length === 0, jsErrors.slice(0, 3).join(" || "));
await browser.close(); server.kill();
const fails = results.filter(r => !r.ok).length;
console.log(`\n${results.length - fails}/${results.length} aprovados`);
process.exit(fails ? 1 : 0);

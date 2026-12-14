// Verificação pós-publicação (somente leitura, exceto o envio de teste do Tally feito por tally-real.mjs).
// Uso: CHROME_EXE=... node verificar-producao.mjs https://www.nuvixhub.com.br
import { chromium } from "playwright";
const BASE = process.argv[2] || "https://www.nuvixhub.com.br";
const out = [];
const check = (n, ok, d = "") => { out.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  | " + d : ""}`); };

for (const p of ["/", "/demonstracao", "/diagnostico", "/obrigado", "/privacidade", "/termos"]) {
  const r = await fetch(BASE + p); check(`HTTP 200 ${p}`, r.status === 200, String(r.status));
}
const api = await fetch(BASE + "/api/diagnostico", { cache: "no-store" });
const body = await api.json().catch(() => ({}));
check("Diagnóstico: variáveis presentes (GET devolve desafio assinado)", api.status === 200 && /^\d{13}\.[a-f0-9]{64}$/.test(body.challenge || ""), `HTTP ${api.status}`);

const browser = await chromium.launch({ executablePath: process.env.CHROME_EXE });
for (const consent of [null, "rejected", "accepted"]) {
  const ctx = await browser.newContext({ locale: "pt-BR" });
  if (consent) await ctx.addInitScript(v => localStorage.setItem("nuvix_cookie_consent", v), consent);
  const tags = [];
  ctx.on("request", r => { if (r.url().includes("googletagmanager.com/gtag/js")) tags.push(r.url()); });
  const page = await ctx.newPage();
  await page.goto(BASE + "/demonstracao", { waitUntil: "networkidle" });
  const banner = await page.getByRole("button", { name: "Aceitar" }).count();
  if (consent === "accepted") check("Consentido: gtag AW-18544891069 carrega", tags.some(u => u.includes("AW-18544891069")));
  else check(`Consentimento ${consent ?? "não dado"}: nenhuma tag do Google carrega`, tags.length === 0);
  if (!consent) check("Banner de cookies aparece para visitante novo", banner > 0);
  await ctx.close();
}
await browser.close();
console.log(`\n${out.filter(Boolean).length}/${out.length} aprovados`);
process.exit(out.every(Boolean) ? 0 : 1);

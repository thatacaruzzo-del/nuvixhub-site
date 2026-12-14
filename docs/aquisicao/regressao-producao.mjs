import { chromium } from "playwright";
const BASE = process.argv[2], SHOTS = process.argv[3]; const r = [];
const check = (n, ok, d = "") => { r.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  | " + d : ""}`); };
const pages = ["/", "/demonstracao", "/diagnostico", "/obrigado", "/privacidade", "/termos"];
const seen = new Set(), bad = [];
for (const p of pages) { const html = await (await fetch(BASE + p)).text();
  for (const [, h] of html.matchAll(/href="(\/[^"#]*)/g)) { if (seen.has(h) || h.startsWith("/_next")) continue; seen.add(h);
    const x = await fetch(BASE + h); if (x.status >= 400) bad.push(`${h} ${x.status}`); } }
check(`Links internos sem erro (${seen.size})`, !bad.length, bad.join(","));
const b = await chromium.launch({ executablePath: process.env.CHROME_EXE });
for (const [label, vp] of [["desktop", { width: 1366, height: 900 }], ["celular", { width: 390, height: 844 }]]) {
  const ctx = await b.newContext({ viewport: vp, locale: "pt-BR" });
  await ctx.addInitScript(() => localStorage.setItem("nuvix_cookie_consent", "accepted"));
  await ctx.route(/^https:\/\/wa\.me\//, x => x.fulfill({ body: "wa" }));
  const conv = []; ctx.on("request", q => { if (q.url().includes("en=conversion")) conv.push(q.url()); });
  const errs = [];
  for (const p of pages) { const pg = await ctx.newPage();
    pg.on("pageerror", e => errs.push(`${p}: ${e.message}`));
    await pg.goto(BASE + p, { waitUntil: "networkidle" });
    const over = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    if (over) errs.push(`${p}: rolagem horizontal`);
    if (p === "/" || p === "/demonstracao") await pg.screenshot({ path: `${SHOTS}/producao-${p === "/" ? "home" : "demonstracao"}-${label}.png` });
    await pg.close(); }
  check(`${label}: 6 páginas sem erro de JavaScript e sem rolagem horizontal`, !errs.length, errs.slice(0, 3).join(" || "));
  const pg = await ctx.newPage(); await pg.goto(BASE + "/", { waitUntil: "networkidle" });
  const hrefs = await pg.$$eval("a", a => a.map(x => x.getAttribute("href")));
  check(`${label}: CTAs da home levam a /demonstracao e WhatsApp`, hrefs.includes("/demonstracao") && hrefs.some(h => h?.startsWith("https://wa.me/5511947460614")));
  await pg.locator('a[href^="https://wa.me/5511947460614"]').first().click(); await pg.waitForTimeout(2500);
  check(`${label}: WhatsApp abre e (sem rótulo no piloto) não envia conversão`, pg.url().startsWith("https://wa.me/") && conv.length === 0, `${conv.length} conversões`);
  await ctx.close();
}
await b.close(); console.log(`\n${r.filter(Boolean).length}/${r.length} aprovados`); process.exit(r.every(Boolean) ? 0 : 1);

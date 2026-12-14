// Gera CSV de importação do Google Ads Editor e valida limites/coerência. Uso: node gerar-campanha.mjs <pasta-saida>
// Diretrizes aprovadas em 14/12/2026: SP por presença, R$ 5/dia, CPC máx. R$ 2, teto acumulado R$ 150,
// MEI e NFS-e NÃO negativados genericamente, foco em intenção de contratação.
import fs, { writeFileSync } from "node:fs";
const OUT = process.argv[2];
const C = "NuvixHub | Pesquisa | SP | ERP NF-e NFC-e | Piloto";
const SUFFIX = "utm_source=google&utm_medium=cpc&utm_campaign=piloto-sp-erp&utm_content={adgroupid}&utm_term={keyword}";
const DEMO = "https://www.nuvixhub.com.br/demonstracao";
const BUDGET = 5, CPC = 2, CAP = 150, START = "2026-12-16";
const DAYS = CAP / BUDGET; // 30 dias
const END = new Date(Date.parse(START) + (DAYS - 1) * 864e5).toISOString().slice(0, 10);

const groups = [
  { name: "NFC-e Loja", url: DEMO, cpc: CPC.toFixed(2), path: ["nfc-e", "demonstracao"],
    // NFC-e exige sistema emissor: quem procura está perto de contratar.
    kw: ["sistema para emitir nfce", "sistema para emitir nfc-e", "sistema emissor de nfce", "emissor de nfce",
         "emissor nfc-e", "sistema nfce", "sistema para loja com nota fiscal", "sistema de vendas com nota fiscal"],
    h: ["Sistema Emissor de NFC-e", "NFC-e Direto com a SEFAZ", "NFC-e e NF-e no Mesmo ERP", "Planos a Partir de R$ 147,90",
        "Demonstração Gratuita", "Vendas e Estoque Integrados", "Para Lojas e Pequenas Empresas", "Acompanhe as Autorizações",
        "Atendimento Próximo", "Agende sua Demonstração", "Sistema para Emitir NFC-e", "Financeiro no Mesmo Sistema"],
    d: ["Emita NFC-e e NF-e diretamente com a SEFAZ e acompanhe as autorizações no próprio ERP.",
        "Venda com nota fiscal, controle o estoque e o financeiro. Planos desde R$ 147,90/mês.",
        "Veja o sistema funcionando antes de contratar. Solicite uma demonstração gratuita.",
        "Atendimento próximo na implantação. Fale com a equipe pelo formulário ou pelo WhatsApp."] },
  { name: "ERP com Nota Fiscal", url: DEMO, cpc: CPC.toFixed(2), path: ["erp", "demonstracao"],
    kw: ["erp com emissão de nota fiscal", "erp com nfe", "sistema erp para pequenas empresas", "erp para pequenas empresas",
         "sistema de gestão com nota fiscal", "sistema de gestão com emissão de nota fiscal", "sistema emissor de nfe",
         "sistema para emitir nfe", "sistema para emitir nota fiscal eletrônica", "sistema de nfe e nfce"],
    h: ["ERP para Pequenas Empresas", "ERP com Emissão de NF-e", "NF-e e NFC-e Direto na SEFAZ", "Planos a Partir de R$ 147,90",
        "Demonstração Gratuita", "Vendas, Estoque e Financeiro", "Gestão e Nota Fiscal Juntas", "Atendimento Próximo",
        "Organize seu Financeiro", "Controle seu Estoque", "Agende sua Demonstração", "Sistema de Gestão com NF-e"],
    d: ["Vendas, estoque, financeiro e notas fiscais em um só lugar. Planos desde R$ 147,90/mês.",
        "Emita NF-e e NFC-e diretamente com a SEFAZ, sem depender de outro sistema emissor.",
        "Conheça o ERP na prática com uma demonstração gratuita e tire suas dúvidas com a equipe.",
        "Para pequenas empresas que querem organizar a gestão e emitir notas sem complicação."] },
];

// Negativas de frase, só para intenção que não é contratar. MEI e NFS-e ficam liberados (públicos atendidos).
const negatives = [
  // procura por grátis/pirata
  "gratis", "grátis", "gratuito", "gratuita", "free", "download", "baixar", "crack",
  // estudo e emprego
  "curso", "apostila", "aula", "tutorial", "vaga", "vagas", "emprego", "estágio", "salário", "tcc", "monografia",
  // informacional / faça você mesmo
  "o que é", "significado", "como emitir", "como fazer", "passo a passo", "modelo", "planilha", "excel", "exemplo",
  // serviços de governo e pós-emissão (não é compra de sistema)
  "receita federal", "prefeitura", "nota fiscal paulista", "consulta", "consultar", "validar", "cancelar",
  "carta de correção", "segunda via", "2 via", "danfe", "chave de acesso", "emissor nacional", "portal nacional",
  "das mei", "boleto das", "declaração anual", "abrir empresa", "abrir cnpj", "certificado digital", "produtor rural",
  "nota fiscal avulsa", "sebrae",
  // cliente de outro sistema
  "login", "entrar", "telefone", "suporte", "sac",
  // concorrentes (CPC alto, baixa conversão em piloto)
  "bling", "tiny", "omie", "conta azul", "contaazul", "totvs", "protheus", "sap", "sankhya", "linx", "olist", "marketup", "egestor"];
const cols = ["Campaign", "Campaign Type", "Networks", "Budget", "Budget type", "Bid Strategy Type", "Campaign Status",
  "Start Date", "End Date", "Languages", "Location ID", "Targeting method", "Exclusion method", "Final URL suffix", "Ad Schedule", "Ad Group", "Max CPC", "Ad Group Status",
  "Keyword", "Criterion Type", "Status",
  ...Array.from({ length: 15 }, (_, i) => `Headline ${i + 1}`), ...Array.from({ length: 4 }, (_, i) => `Description ${i + 1}`),
  "Final URL", "Path 1", "Path 2"];
const rows = [];
const row = o => rows.push(cols.map(c => o[c] ?? ""));
const sched = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(d => `(${d}[08:00-20:00])`).join(";");

row({ Campaign: C, "Campaign Type": "Search", Networks: "Google search", Budget: BUDGET.toFixed(2), "Budget type": "Daily",
  "Bid Strategy Type": "Manual CPC", "Campaign Status": "Paused", "Start Date": START, "End Date": END,
  Languages: "pt", "Location ID": "20106", "Targeting method": "Location of presence", "Exclusion method": "Location of presence",
  "Final URL suffix": SUFFIX, "Ad Schedule": sched });
for (const n of negatives) row({ Campaign: C, Keyword: n, "Criterion Type": "Campaign Negative Phrase" });
const errors = [];
// Guardas das diretrizes
if (BUDGET * DAYS > CAP) errors.push("orçamento x dias passa do teto");
if (Number(CPC) > 2) errors.push("CPC acima de R$ 2,00");
for (const n of negatives) if (/^(mei|nfs-?e|nota fiscal de servi[cç]o)$/i.test(n)) errors.push(`negativa genérica proibida: ${n}`);
// Coerência: cada afirmação usada nos anúncios precisa existir no site (home + página de destino)
const SITE = process.argv[3];
if (SITE) {
  const site = ["app/page.tsx", "app/demonstracao/form.tsx", "app/demonstracao/page.tsx"].map(f => fs.readFileSync(`${SITE}/${f}`, "utf8")).join(" ").toLowerCase();
  const claims = ["147,90", "sefaz", "nfc-e", "nf-e", "estoque", "financeiro", "demonstração", "atendimento próximo", "autorizações", "whatsapp", "pequenas empresas", "vendas"];
  const adText = groups.flatMap(g => [...g.h, ...g.d]).join(" ").toLowerCase();
  for (const c of claims) if (adText.includes(c) && !site.includes(c)) errors.push(`afirmação "${c}" está no anúncio e não no site`);
  for (const bad of ["pdv", "melhor", "nº 1", "teste grátis", "sem mensalidade", "grátis para sempre"]) if (adText.includes(bad)) errors.push(`afirmação não comprovada: ${bad}`);
  console.log("Coerência anúncio x site: verificada (" + claims.filter(c => adText.includes(c)).join(", ") + ")");
}
for (const g of groups) {
  row({ Campaign: C, "Ad Group": g.name, "Max CPC": g.cpc, "Ad Group Status": "Enabled" });
  for (const k of g.kw) for (const t of ["Phrase", "Exact"]) {
    if (negatives.some(n => (" " + k + " ").includes(" " + n + " "))) errors.push(`palavra-chave "${k}" bloqueada por negativa`);
    row({ Campaign: C, "Ad Group": g.name, Keyword: k, "Criterion Type": t, Status: "Enabled" });
  }
  const ad = { Campaign: C, "Ad Group": g.name, "Final URL": g.url, "Path 1": g.path[0], "Path 2": g.path[1], Status: "Enabled" };
  g.h.forEach((h, i) => { ad[`Headline ${i + 1}`] = h; if (h.length > 30) errors.push(`título >30: "${h}" (${h.length})`); });
  g.d.forEach((d, i) => { ad[`Description ${i + 1}`] = d; if (d.length > 90) errors.push(`descrição >90: "${d}" (${d.length})`); });
  g.path.forEach(p => { if (p.length > 15) errors.push(`caminho >15: ${p}`); });
  if (new Set(g.h).size !== g.h.length) errors.push(`títulos repetidos em ${g.name}`);
  row(ad);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
const esc = v => /[",\n;]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v;
writeFileSync(`${OUT}/google-ads-editor-importacao.csv`, "﻿" + [cols, ...rows].map(r => r.map(esc).join(",")).join("\r\n"), "utf8");
console.log(`OK: ${C} | SP (20106) por presença | R$ ${BUDGET}/dia x ${DAYS} dias (${START} a ${END}) = teto R$ ${BUDGET * DAYS} | CPC máx. R$ ${CPC} | ${groups.length} grupos, ${groups.reduce((s, g) => s + g.kw.length * 2, 0)} palavras-chave (${groups.reduce((s, g) => s + g.kw.length, 0)} termos x frase/exata), ${negatives.length} negativas, ${groups.length} RSAs`);
for (const g of groups) console.log(`${g.name}: títulos ${Math.max(...g.h.map(h => h.length))} máx, descrições ${Math.max(...g.d.map(d => d.length))} máx`);

// Gera CSV de importação do Google Ads Editor e valida limites. Uso: node campanha.mjs <pasta-saida>
import { writeFileSync } from "node:fs";
const OUT = process.argv[2];
const C = "NuvixHub | Pesquisa | ERP NF-e | Dez26";
const SUFFIX = "utm_source=google&utm_medium=cpc&utm_campaign=erp-nfe-dez26&utm_content={adgroupid}&utm_term={keyword}";
const DEMO = "https://www.nuvixhub.com.br/demonstracao";
const DIAG = "https://www.nuvixhub.com.br/diagnostico";

const groups = [
  { name: "Emissor NF-e NFC-e", url: DEMO, cpc: "3.00", path: ["emissor", "nfe-nfce"],
    kw: ["sistema emissor de nota fiscal", "emissor de nfe", "emissor de nf-e", "emissor nfc-e", "emissor de nfce",
         "sistema para emitir nota fiscal", "programa para emitir nota fiscal", "sistema de nfe", "sistema nfc-e para loja"],
    h: ["Emissor de NF-e e NFC-e", "Emissão Direta com a SEFAZ", "ERP com Nota Fiscal Integrada", "Planos a Partir de R$ 147,90",
        "Demonstração Gratuita", "NF-e, NFC-e, Estoque e Caixa", "Nota Fiscal Ligada ao Estoque", "Acompanhe as Autorizações",
        "Atendimento Próximo", "Feito para Pequenas Empresas", "Fale com um Especialista", "Agende sua Demonstração"],
    d: ["Emita NF-e e NFC-e diretamente com a SEFAZ e acompanhe as autorizações no próprio ERP.",
        "Nota fiscal ligada ao estoque, às vendas e ao financeiro. Planos desde R$ 147,90/mês.",
        "Veja o sistema funcionando com seus casos reais. Solicite uma demonstração gratuita.",
        "Sistema de gestão para pequenas empresas, com atendimento próximo de quem implanta."] },
  { name: "ERP Pequena Empresa", url: DEMO, cpc: "3.00", path: ["erp", "pequena-empresa"],
    kw: ["erp para pequenas empresas", "sistema erp para pequenas empresas", "sistema de gestão para pequenas empresas",
         "erp com emissão de nota fiscal", "sistema de gestão com nota fiscal", "erp com nfe", "sistema erp com nfe",
         "sistema de gestão empresarial com nota fiscal"],
    h: ["ERP para Pequenas Empresas", "Gestão com Nota Fiscal", "NF-e e NFC-e Direto na SEFAZ", "Planos a Partir de R$ 147,90",
        "Demonstração Gratuita", "Vendas, Estoque e Financeiro", "Tudo em um Só Sistema", "Atendimento Próximo",
        "Organize seu Financeiro", "Controle seu Estoque", "Agende sua Demonstração", "Fale pelo WhatsApp"],
    d: ["Vendas, estoque, financeiro e notas fiscais em um só lugar. Planos desde R$ 147,90/mês.",
        "Emita NF-e e NFC-e diretamente com a SEFAZ, sem depender de outro sistema emissor.",
        "Conheça o ERP na prática com uma demonstração gratuita e tire suas dúvidas com a equipe.",
        "Feito para pequenas empresas que querem organizar a gestão e emitir notas sem complicação."] },
];

const negatives = ["gratis", "grátis", "gratuito", "gratuita", "free", "download", "baixar", "crack", "curso", "apostila",
  "vaga", "vagas", "emprego", "estágio", "salário", "o que é", "como funciona o", "modelo", "planilha", "excel", "pdf",
  "sebrae", "receita federal", "prefeitura", "nota fiscal paulista", "consulta", "consultar", "cancelar", "carta de correção",
  "segunda via", "2 via", "login", "entrar", "telefone", "suporte", "certificado digital", "mei", "nfs-e", "nfse",
  "nota fiscal de serviço", "nota fiscal eletrônica de serviço", "danfe", "chave de acesso", "bling", "tiny", "omie",
  "conta azul", "contaazul", "totvs", "sap", "sankhya", "linx", "olist", "senior", "protheus", "tcc", "monografia"];

const cols = ["Campaign", "Campaign Type", "Networks", "Budget", "Budget type", "Bid Strategy Type", "Campaign Status",
  "Start Date", "End Date", "Languages", "Location ID", "Final URL suffix", "Ad Schedule", "Ad Group", "Max CPC", "Ad Group Status",
  "Keyword", "Criterion Type", "Status",
  ...Array.from({ length: 15 }, (_, i) => `Headline ${i + 1}`), ...Array.from({ length: 4 }, (_, i) => `Description ${i + 1}`),
  "Final URL", "Path 1", "Path 2"];
const rows = [];
const row = o => rows.push(cols.map(c => o[c] ?? ""));
const sched = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(d => `(${d}[08:00-20:00])`).join(";");

row({ Campaign: C, "Campaign Type": "Search", Networks: "Google search", Budget: "10.00", "Budget type": "Daily",
  "Bid Strategy Type": "Manual CPC", "Campaign Status": "Paused", "Start Date": "2026-12-16", "End Date": "2026-12-30",
  Languages: "pt", "Location ID": "2076", "Final URL suffix": SUFFIX, "Ad Schedule": sched });
for (const n of negatives) row({ Campaign: C, Keyword: n, "Criterion Type": "Campaign Negative Phrase" });
const errors = [];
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
console.log(`OK: 1 campanha, ${groups.length} grupos, ${groups.reduce((s, g) => s + g.kw.length * 2, 0)} palavras-chave, ${negatives.length} negativas, ${groups.length} RSAs; títulos<=30, descrições<=90, caminhos<=15, nenhuma palavra-chave bloqueada por negativa.`);
for (const g of groups) console.log(`${g.name}: títulos ${Math.max(...g.h.map(h => h.length))} máx, descrições ${Math.max(...g.d.map(d => d.length))} máx`);

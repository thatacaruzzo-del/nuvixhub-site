export const segments = [
  "Comércio varejista", "Comércio atacadista e distribuição", "Prestação de serviços",
  "E-commerce e marketplaces", "Indústria e fabricação", "Transporte e logística", "Outros segmentos",
];

const operations = [
  "o estoque", "o estoque", "os serviços e as ordens de serviço",
  "o estoque", "a produção e o estoque", "as operações de transporte", "os processos operacionais",
];

export const volumes = ["Nenhuma atualmente", "Até 50", "De 51 a 200", "Mais de 200"];

const fiscalDocument = ["notas de venda", "notas de venda e distribuição", "notas fiscais de serviço", "notas dos pedidos online", "notas de produção e venda", "documentos fiscais da operação de transporte", "notas fiscais"];
// Heuristic weights; each row totals 10. Not an empirically calibrated model.
export const weights = [[2,1,3,3,1],[2,2,3,2,1],[2,1,3,3,1],[2,2,3,2,1],[2,2,3,2,1],[3,2,2,2,1],[2,2,2,3,1]];
export function questions(segment = 0) {
  return [
    { title: "Qual é o segmento da sua empresa?", options: segments },
    { title: `Como você emite ${fiscalDocument[segment] ?? fiscalDocument[0]}?`, options: ["Utilizo um sistema integrado", "Utilizo um emissor separado", "Faço manualmente ou dependo da contabilidade"] },
    { title: `Quando há uma rejeição na emissão de ${fiscalDocument[segment] ?? fiscalDocument[0]}, você identifica o motivo?`, options: ["Sim, imediatamente", "Preciso buscar ajuda", "Tenho muita dificuldade"] },
    { title: `Como você controla ${operations[segment]}?`, options: ["Em um sistema integrado", "Em planilhas ou sistemas separados", "Não tenho um controle eficiente"] },
    { title: "Você sabe quanto sua empresa vendeu, quanto tem a receber e qual é o seu lucro?", options: ["Sim, acompanho em tempo real", "Consigo acompanhar parcialmente", "Não tenho essas informações facilmente"] },
    { title: "Você recebe avisos antes do vencimento do certificado digital?", options: ["Sim", "Não tenho certeza", "Não"] },
    { title: "Quantas notas fiscais sua empresa emite por mês?", options: volumes },
  ];
}

export const campaignKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "utm_source_platform", "utm_creative_format", "utm_marketing_tactic"];

export function validAnswers(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 7 && questions(value[0]).every(({ options }, index) =>
    Number.isInteger(value[index]) && value[index] >= 0 && value[index] < options.length);
}

export function result(answers: number[]) {
  const operation = operations[answers[0]];
  const topics = [
    { title: "Emissão fiscal fora do fluxo de gestão", short: "Emissão de notas fiscais", advice: "Centralize os dados usados na emissão e confira os cadastros fiscais.", product: "O módulo fiscal reúne emissão direta com a SEFAZ e gestão empresarial." },
    { title: "Dificuldade para identificar rejeições fiscais", short: "Identificação de rejeições de notas", advice: "Registre os motivos das rejeições e revise os cadastros mais afetados.", product: "Acompanhe os retornos da emissão fiscal em um só lugar." },
    { title: `Controle operacional a melhorar ao gerenciar ${operation}`, short: `Controle de ${operation.replace(/^(os?|as?) /, "").replace(" e as ", " e ")}`, advice: `Centralize os registros para acompanhar ${operation} com uma rotina de conferência.`, product: `Conheça os recursos de gestão da Nuvixhub para acompanhar ${operation}.` },
    { title: "Visibilidade limitada sobre vendas, recebíveis e lucro", short: "Acompanhamento de vendas, recebíveis e lucro", advice: "Concilie recebimentos e despesas e acompanhe o resultado mensal.", product: "Use o financeiro para acompanhar contas a receber e comparar previsto com realizado." },
    { title: "Vencimento do certificado sem aviso confirmado", short: "Aviso de vencimento do certificado digital", advice: "Registre a validade e agende a renovação com antecedência.", product: "Na orientação, avalie como organizar a rotina do certificado junto à emissão fiscal." },
  ];
  const scored = answers.slice(1, 6);
  const segmentWeights = weights[answers[0]];
  const score = Math.round(scored.reduce((total, answer, i) => total + (2 - answer) * segmentWeights[i] / 2, 0));
  const difficulties = topics.filter((_, index) => scored[index] > 0)
    .sort((a, b) => scored[topics.indexOf(b)] * segmentWeights[topics.indexOf(b)] - scored[topics.indexOf(a)] * segmentWeights[topics.indexOf(a)]);
  return {
    score, difficulties, segment: segments[answers[0]], volume: volumes[answers[6]],
    classification: score <= 3 ? "Sua gestão precisa de atenção" :
      score <= 7 ? "Sua empresa tem oportunidades de melhoria" : "Sua empresa está pronta para evoluir",
  };
}

export function whatsappUrl(summary: ReturnType<typeof result>) {
  const topics = summary.difficulties.slice(0, 3).map(item => `• ${item.short}`);
  const message = [
    "Olá! Fiz o diagnóstico da Nuvixhub e gostaria de uma orientação para minha empresa.",
    "",
    `*Segmento:* ${summary.segment}`,
    `*Pontuação:* ${summary.score}/10`,
    ...(topics.length ? ["", "*Pontos de atenção*", ...topics] : []),
  ].join("\n");
  return `https://wa.me/5511947460614?text=${encodeURIComponent(message)}`;
}

export function normalizePhone(value: string) {
  if (!/^[+\d() .-]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, "");
  const local = digits.length === 13 && digits.startsWith("55") ? digits.slice(2) : digits;
  return /^[1-9][1-9]9\d{8}$/.test(local) ? `55${local}` : null;
}

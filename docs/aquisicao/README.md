# Aquisição Google Ads: piloto publicado (14/12/2026)

## Publicação (autorizada e feita em 14/12/2026)

- Plano conferido nas regras do produto: R$ 147,90 = plano interno "Pro" (Efí 14790), libera `notas_fiscais` (NF-e, NFC-e, NFS-e),
  cota de 50 notas/mês somando os três tipos (`plano_cota_nf`, `checarCotaNF` em `emitir-nfe` e `emitir-nfce`).
- Vercel Production: `NEXT_PUBLIC_GOOGLE_ADS_ID` e `NEXT_PUBLIC_ADS_DEMO_LABEL` criadas; `DIAGNOSTIC_*` intactas.
- `main` avançado por fast-forward `0fdd456..69c51cc`; deploy de produção concluído.
- `evidencias/producao-depois-da-publicacao.txt`: 11/11. `evidencias/regressao-producao.txt`: 7/7 (16 links, 6 páginas sem erro em desktop e celular).
- `evidencias/tally-real-producao.txt`: envio real em produção, conversão `AW-18544891069/WarvCKvLtswdEL2p8opF` enviada 1 vez e **Google respondeu HTTP 200**.
- 3 envios de teste no Tally com nome "TESTE AUTOMATIZADO NUVIX - ignorar" (18:31 e 18:41 UTC); podem ser apagados.

## Travas do teto de R$ 150 (pagamento por Pix, pré-pago)

1. **Saldo**: o Google só gasta o saldo pré-pago. Antes do Pix, ver o saldo atual (Faturamento > Resumo). Pagar por Pix só o que faltar para R$ 150,00. A reserva de R$ 30 fica fora do Google Ads.
2. **Regra automática** (Ferramentas > Regras > Campanhas > Pausar): campanha piloto, condição "Custo > R$ 140" no período "Todo o período", frequência "A cada hora".
3. **Orçamento total da campanha** (se o Editor oferecer ao importar): trocar para "Orçamento total" R$ 150, 30 dias, antes de postar. O Google diz: "you will never be charged more than your total budget". O tipo não pode ser mudado depois de postar.

# Versão aprovada

Branch `feat/aquisicao-erp-20261214`, merge limpo no `main` (fast-forward). Conta `AW-18544891069`.

## Piloto: só a conversão de demonstração

| Conversão | Situação no piloto |
|---|---|
| Demonstração `WarvCKvLtswdEL2p8opF` | Ativa. Dispara 1 vez no envio real do Tally `Bz5ERA`. |
| WhatsApp | Código pronto, **inerte** até existir `NEXT_PUBLIC_ADS_WHATSAPP_LABEL`. Link continua funcionando. |
| Diagnóstico (lead novo) | Código pronto, **inerte** até existir `NEXT_PUBLIC_ADS_LEAD_LABEL`. Lead continua gravando. |

Ativar depois = criar a ação no Google Ads, mandar o rótulo, eu cadastro a variável e faço deploy. Nada mais muda.

## Evidências (pasta `evidencias/`)

- `e2e-piloto.txt`: 29/29 no build piloto (rotas, 16 links internos, cookies não dado/recusado/aceito, demo converte 1 vez, WhatsApp e diagnóstico sem rótulo não quebram, diagnóstico grava, sem erro de JavaScript, mobile).
- `e2e-resultado.txt`: 27/27 no build completo (3 conversões).
- `tally-real.txt` + `tally-real-enviado.png`: **envio real** do formulário Tally pela página `/demonstracao`; o Tally emitiu `Tally.FormSubmitted` (formId `Bz5ERA`) e a página disparou 1 conversão com o rótulo da demo. O gtag manda o par padrão `googleadservices.com/pagead/conversion` + `google.com/pagead/1p-conversion` (é uma conversão só). Hits abortados no teste local. 2 envios de teste ficaram no Tally com nome "TESTE AUTOMATIZADO NUVIX - ignorar" (14/12/2026 18:31 UTC); podem ser apagados.
- `producao-antes-da-publicacao.txt`: produção hoje = 9/11 (falham só `/demonstracao` 404 e tag ausente, resolvidos pela publicação). Variáveis do diagnóstico presentes e API respondendo.
- `verificar-producao-ensaio-local.txt`: 11/11 do script pós-publicação ensaiado localmente.

Nenhum arquivo de configuração, variável de ambiente, rota de API, Supabase, ERP ou fiscal é alterado por esta branch.

## Campanha (`google-ads-editor-importacao.csv`, gerada por `gerar-campanha.mjs`)

- Só Rede de Pesquisa, **pausada**. Estado de São Paulo (ID 20106, conferido no arquivo oficial do Google de 06/10/2026), **por presença**.
- R$ 5,00/dia x 30 dias (16/12/2026 a 14/01/2027) = teto R$ 150,00. O Google pode gastar até 2x num dia, mas não cobra mais que orçamento diário x dias ativos no mês. Reserva de R$ 30,00 fora.
- CPC manual máx. R$ 2,00. Seg. a sáb., 8h às 20h. Português.
- 2 grupos, 18 termos em frase e exata (36), 69 negativas. MEI e NFS-e **não** negativados; só buscas de governo e grátis (`das mei`, `emissor nacional`, `portal nacional`, `gratuito`...).
  - **NFC-e Loja**: quem procura emissor de NFC-e precisa de sistema (maior intenção de compra).
  - **ERP com Nota Fiscal**: ERP/gestão com NF-e para pequenas empresas.
- Destino único: `https://www.nuvixhub.com.br/demonstracao` (H1 "ERP com emissão de NF-e e NFC-e direta com a SEFAZ", preço R$ 147,90).
- O gerador barra: CPC > 2, orçamento x dias > 150, negativa genérica de MEI/NFS-e, título > 30, descrição > 90, palavra-chave bloqueada por negativa, afirmação do anúncio que não existe no site, e termos não comprovados ("PDV", "melhor", "teste grátis").

## Etapa única de intervenção manual

**1. Responder com a autorização** (e confirmar: o plano de R$ 147,90 inclui emissão de NF-e/NFC-e? Se não, troco "Planos a partir de R$ 147,90" nos anúncios antes de importar). Com isso eu executo:
   - variáveis de Production na Vercel: `NEXT_PUBLIC_GOOGLE_ADS_ID=AW-18544891069`, `NEXT_PUBLIC_ADS_DEMO_LABEL=WarvCKvLtswdEL2p8opF`;
   - merge no `main` + push (publica o site);
   - `verificar-producao.mjs` (esperado 11/11) e `tally-real.mjs` com `POST_PUBLISH=1` (envio de teste real, hit chega ao Google e a resposta HTTP é registrada).

**2. No Google Ads Editor (cerca de 10 min, em uma sessão):**
   - Baixar a conta. Campanha antiga: status **Pausada**; conferir que não usa orçamento compartilhado.
   - Conta > Importar > Do arquivo: `google-ads-editor-importacao.csv`. Na campanha nova, conferir Local = Estado de São Paulo e Opções de local = **Presença** (se o Editor ignorar a coluna, marcar manualmente).
   - Metas: a conversão de demonstração como **Principal**; as outras (se existirem) como secundárias.
   - Postar. A campanha sobe pausada.

**3. Ativar a campanha** quando quiser (ajustar início/fim mantendo 30 dias).

Recebimento no Google Ads: em até 3 h após o teste do passo 1 o diagnóstico da tag mostra atividade. A coluna "Conversões" só conta envios que vieram de clique em anúncio, então a primeira conversão contada aparece depois que a campanha estiver ativa e alguém pedir demonstração.

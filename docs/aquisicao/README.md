# Aquisição Google Ads: estado em 14/12/2026

Branch `feat/aquisicao-erp-20261214`. Conta Google Ads `AW-18544891069`.

## Pronto e testado

| Conversão | Quando dispara | Rótulo | Estado |
|---|---|---|---|
| Demonstração | Envio real do Tally `Bz5ERA` (evento `Tally.FormSubmitted`, origem `tally.so`), 1 vez por visita | `WarvCKvLtswdEL2p8opF` | Validada (E2E) |
| WhatsApp | Clique em link `wa.me/5511947460614` | `NEXT_PUBLIC_ADS_WHATSAPP_LABEL` | Código validado; falta criar a ação na conta |
| Diagnóstico | Lead **novo** gravado pelo banco (`created`); duplicado não conta | `NEXT_PUBLIC_ADS_LEAD_LABEL` | Código validado; falta criar a ação na conta |

Tudo só dispara com consentimento de cookies aceito. `/obrigado` não dispara mais conversão (antes enviava sem rótulo).

Teste E2E: `node docs/aquisicao/e2e-aquisicao.mjs <pasta-do-site> <pasta-prints>` depois de `next build`
(precisa do pacote `playwright` instalado fora do projeto). Resultado: `evidencias/e2e-resultado.txt` (27/27).
Os envios ao Google são interceptados e abortados no teste; nenhuma conversão falsa chega à conta.

Integração: o site usa gtag direto (`AdScripts.tsx`). O contêiner GTM-5DGCKP8Q **não** é necessário e não foi instalado
(duas tags medindo a mesma conversão duplicariam a contagem). Google Ads API exige token de desenvolvedor aprovado via
conta de administrador (análise de dias); por isso a campanha vai por arquivo do Google Ads Editor (gratuito).

## Campanha (arquivo `google-ads-editor-importacao.csv`)

- Só Rede de Pesquisa do Google (sem parceiros, sem Display), status **Pausada**.
- R$ 10,00/dia de 16/12 a 30/12/2026 (15 dias = teto de R$ 150,00; reserva de R$ 30,00 fica fora).
- CPC manual R$ 3,00, seg. a sáb. 8h às 20h, português, Brasil.
- 2 grupos (Emissor NF-e NFC-e; ERP Pequena Empresa), 34 palavras-chave (frase + exata, sem ampla), 57 negativas, 2 anúncios responsivos.
- Destino: `https://www.nuvixhub.com.br/demonstracao` (UTMs via sufixo de URL final).
- Regenerar/validar: `node docs/aquisicao/gerar-campanha.mjs <pasta>` (barra título > 30, descrição > 90, caminho > 15 e palavra-chave bloqueada por negativa).

## Etapa única de autorização (fundadora)

1. **Publicar o site**: aprovar o merge desta branch no `main` (hoje `/demonstracao` dá 404 em produção).
2. **Google Ads, Metas > Conversões > Nova > Site > instalar manualmente**: criar
   "WhatsApp clique" (categoria Contato) e "Diagnóstico lead" (categoria Enviar formulário de lead), contagem "Uma", sem valor.
   Copiar os 2 rótulos (parte depois da barra em `send_to`).
3. **Campanha antiga**: no Google Ads Editor, baixar a conta e mudar a campanha antiga para **Pausada** (ou Removida). Conferir que ela não usa orçamento compartilhado.
4. **Importar** `google-ads-editor-importacao.csv` no Editor (Conta > Importar > Do arquivo), revisar e **Postar**. A campanha entra pausada.
5. **Ativar** a campanha nova quando quiser começar (data de início/fim ajustável no Editor).

Com os rótulos do passo 2, as variáveis da Vercel (Preview e Production) são:
`NEXT_PUBLIC_GOOGLE_ADS_ID=AW-18544891069`, `NEXT_PUBLIC_ADS_DEMO_LABEL=WarvCKvLtswdEL2p8opF`,
`NEXT_PUBLIC_ADS_WHATSAPP_LABEL=<rótulo>`, `NEXT_PUBLIC_ADS_LEAD_LABEL=<rótulo>`, e um novo deploy.

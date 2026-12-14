/* eslint-disable @next/next/no-img-element */
// As capturas usam <img> com versões já prontas em /public/site, e não next/image:
// assim não consomem a cota de otimização de imagens da Vercel.
import BotaoPreferenciasCookies from "./components/BotaoPreferenciasCookies";
import MenuTopo from "./components/MenuTopo";
import ZoomImagens from "./components/ZoomImagens";
import "./v7.css";

const demonstracao = "/demonstracao";
const whatsapp = (texto: string) => `https://wa.me/5511947460614?text=${encodeURIComponent(texto)}`;
const whatsappDemonstracao = whatsapp("Olá! Quero conhecer a Nuvix Hub e agendar uma demonstração.");

const seloDemonstrativo = "Ambiente demonstrativo: Bella Casa Decor (empresa fictícia) • valores ilustrativos";
const seloFiscal = "Captura real do módulo fiscal • Bella Casa Decor (empresa fictícia)";

type Tela = { arquivo: string; titulo: string; texto: string; largura: number; altura: number };

const painel: Tela = { arquivo: "painel-executivo", titulo: "Painel executivo", texto: "Acompanhe indicadores e prioridades da operação.", largura: 1600, altura: 1000 };
const financeiro: Tela = { arquivo: "financeiro", titulo: "Financeiro", texto: "Visualize contas, resultados e fluxo financeiro.", largura: 1600, altura: 1000 };

const telasFiscal: Tela[] = [
  { arquivo: "fiscal-cadastro", titulo: "Cadastro fiscal", texto: "Organize os dados tributários dos produtos.", largura: 1600, altura: 1000 },
  { arquivo: "fiscal-lote", titulo: "Configuração em lote", texto: "Atualize campos fiscais de vários produtos.", largura: 1440, altura: 1250 },
  { arquivo: "fiscal-pendencias", titulo: "Pendências antes da emissão", texto: "Identifique campos necessários antes de enviar a nota.", largura: 1440, altura: 1300 },
  { arquivo: "fiscal-rejeicoes", titulo: "Correção de rejeições", texto: "Consulte o motivo, corrija os dados e reenvie.", largura: 1440, altura: 1000 },
];

const telasSistema: Tela[] = [
  painel,
  financeiro,
  { arquivo: "vendas-pdv", titulo: "Vendas e PDV", texto: "Organize a rotina de vendas e caixa.", largura: 1600, altura: 1000 },
  { arquivo: "estoque", titulo: "Estoque", texto: "Acompanhe produtos e disponibilidade por loja.", largura: 1600, altura: 1000 },
  { arquivo: "rh-ponto", titulo: "RH e ponto", texto: "Organize registros de jornada.", largura: 1600, altura: 1000 },
];

const ofertas = [
  { id: "oferta-comercio", nome: "Comércio", texto: "Vendas, PDV, estoque e financeiro conectados.", botao: "Conversar sobre comércio", mensagem: "Olá! Quero uma demonstração para comércio" },
  { id: "oferta-servicos", nome: "Serviços", texto: "Clientes, ordens de serviço, recebimentos e emissão fiscal compatível.", botao: "Conversar sobre serviços", mensagem: "Olá! Quero uma demonstração para serviços" },
  { id: "oferta-contabilidade", nome: "Contabilidade", texto: "Avalie a emissão fiscal para múltiplos CNPJs e as condições do plano para escritórios.", botao: "Conversar sobre contabilidade", mensagem: "Olá! Quero uma demonstração para contabilidade" },
];

function Marca() {
  return (
    <>
      <img className="official-logo" src="/site/simbolo-nuvixhub.png" alt="Símbolo Nuvix Hub" width={163} height={189} decoding="async" />
      <span><strong>Nuvix</strong> <span style={{ fontWeight: 400 }}>Hub</span></span>
    </>
  );
}

function Captura({ tela, alt, sizes, principal = false }: { tela: Tela; alt: string; sizes: string; principal?: boolean }) {
  const original = `/site/${tela.arquivo}.webp`;
  return (
    <a aria-label={`Ampliar ${tela.titulo}`} className="zoom" href={original}>
      <img
        alt={alt}
        sizes={sizes}
        srcSet={`${[480, 800, 1200].map((l) => `/site/${tela.arquivo}-${l}.webp ${l}w`).join(", ")}, ${original} ${tela.largura}w`}
        src={original}
        width={tela.largura}
        height={tela.altura}
        decoding="async"
        loading={principal ? "eager" : "lazy"}
        fetchPriority={principal ? "high" : undefined}
      />
    </a>
  );
}

function Galeria({ telas, selo, nome }: { telas: Tela[]; selo: string; nome: string }) {
  return (
    <>
      <div aria-label={nome} className="v7gallery" role="region" tabIndex={0}>
        {telas.map((tela) => (
          <article className="v7slide" key={tela.arquivo}>
            <Captura tela={tela} alt={tela.titulo} sizes="(max-width: 600px) 88vw, 480px" />
            <div className="v7copy">
              <strong>{tela.titulo}</strong>
              <p>{tela.texto}</p>
              <small>{selo}</small>
            </div>
          </article>
        ))}
      </div>
      <p className="demo-label">Deslize para ver mais telas · Toque para ampliar</p>
    </>
  );
}

export default function Home() {
  return (
    <div className="v7">
      <header>
        <div className="wrap">
          <a className="brand" href="#inicio"><Marca /></a>
          <MenuTopo />
        </div>
      </header>

      <main>
        <div className="hero" id="inicio">
          <div className="wrap hero-grid">
            <div>
              <p className="eyebrow">Gestão empresarial para quem empreende no Brasil</p>
              <h1>Emita notas fiscais, controle suas vendas e organize seu financeiro em um só lugar.</h1>
              <p className="lead">ERP para pequenas empresas com emissão de NF-e e NFC-e direta com a SEFAZ. Planos a partir de R$ 147,90 por mês.</p>
              <div className="actions">
                <a className="btn" href={whatsappDemonstracao}>Conversar pelo WhatsApp →</a>
                <a className="btn outline" href={demonstracao}>Agendar demonstração gratuita</a>
              </div>
              <p className="muted">A partir de R$ 147,90/mês · Demonstração sem compromisso</p>
            </div>
            <div>
              <div className="shot">
                <Captura tela={painel} alt="Painel executivo: ambiente demonstrativo" sizes="(max-width: 800px) 352px, 540px" principal />
                <p className="demo-label">{seloDemonstrativo}</p>
              </div>
              <p className="image-hint">Tela real do sistema · Toque para ampliar</p>
            </div>
          </div>
        </div>

        <div className="trust">
          <div className="wrap">
            <span>✓ Vendas e estoque</span>
            <span>✓ Financeiro e resultados</span>
            <span>✓ Emissão fiscal</span>
            <span>✓ Atendimento próximo</span>
          </div>
        </div>

        <section className="fiscalproof">
          <div className="wrap">
            <h2>Emissão fiscal integrada à sua gestão</h2>
            <p>Emita documentos fiscais compatíveis com sua operação e acompanhe as autorizações em um só lugar.</p>
          </div>
        </section>

        <div className="quickproof">
          <div className="wrap">
            <strong>Conheça a experiência de quem já usa</strong>
            <a href="#depoimento" style={{ color: "#6436a6", fontWeight: "bold" }}>Ouvir depoimento real de cliente →</a>
          </div>
        </div>

        {/* #produto, #precos e #contato são âncoras da home anterior; continuam funcionando. */}
        <span className="ancora" id="produto" />
        <section id="solucoes">
          <div className="wrap">
            <p className="eyebrow">Para o seu negócio</p>
            <h2>Uma gestão mais simples, do seu jeito.</h2>
            <p className="copy">Você não precisa aprender termos complicados para ter mais controle. Escolha o que faz parte da sua rotina.</p>
            <div className="segments">
              <article className="segment">
                <h3>Para quem tem loja</h3>
                <p>Organize suas vendas, acompanhe o estoque e saiba o que entra e sai do caixa.</p>
                <a href="#oferta-comercio">Ver solução para comércio →</a>
              </article>
              <article className="segment">
                <h3>Para quem presta serviços</h3>
                <p>Gerencie clientes, ordens de serviço, pagamentos e informações importantes de cada atendimento.</p>
                <a href="#oferta-servicos">Ver solução para serviços →</a>
              </article>
              <article className="segment">
                <h3>Para escritórios contábeis</h3>
                <p>Conheça a solução fiscal para atender diferentes empresas com mais organização.</p>
                <a href="#oferta-contabilidade">Ver solução para contabilidade →</a>
              </article>
            </div>
          </div>
        </section>

        <section className="soft" id="ofertas">
          <div className="wrap">
            <h2>Encontre a solução para sua rotina</h2>
            {ofertas.map((o) => (
              <div id={o.id} key={o.id} style={{ padding: "20px 0", borderBottom: "1px solid #e5e1e9" }}>
                <h3>{o.nome}</h3>
                <p>{o.texto}</p>
                <a className="btn" href={whatsapp(o.mensagem)}>{o.botao}</a>
              </div>
            ))}
          </div>
        </section>

        <section className="soft">
          <div className="wrap split">
            <div>
              <p className="eyebrow">Financeiro sem complicação</p>
              <h2>Saiba como está o dinheiro da sua empresa.</h2>
              <p>Contas a pagar e receber, movimentações e relatórios em um só lugar. Tome decisões com as informações que seu negócio já gera todos os dias.</p>
              <a className="btn outline" href="#conversa">Ver demonstração</a>
            </div>
            <div className="shot">
              <Captura tela={financeiro} alt="Financeiro: ambiente demonstrativo" sizes="(max-width: 700px) 94vw, 540px" />
              <p className="demo-label">{seloDemonstrativo}</p>
            </div>
          </div>
        </section>

        <section className="fiscal" id="fiscal">
          <div className="wrap split">
            <div>
              <p className="eyebrow">NuVixHub Fiscal</p>
              <h2>Emita suas notas fiscais sem depender de outro sistema.</h2>
              <p>Emita NF-e e NFC-e diretamente com a SEFAZ e acompanhe as autorizações no ERP. Planos a partir de R$ 147,90 por mês.</p>
              <div className="caps"><span>NF-e</span><span>NFS-e Nacional</span><span>CT-e</span></div>
              <p className="muted">Disponibilidade sujeita ao tipo de documento, regime e compatibilidade da empresa. NFS-e utiliza o padrão nacional; emissores municipais próprios não são atendidos.</p>
              <a className="btn" href={whatsapp("Olá! Quero conhecer o ERP com emissão fiscal direta com a SEFAZ.")}>Falar sobre emissão fiscal</a>{" "}<a className="btn outline" href={demonstracao}>Solicitar demonstração</a>
            </div>
          </div>
        </section>

        <section className="soft">
          <div className="wrap">
            <p className="eyebrow">Fiscal na prática</p>
            <h2>Mais clareza na hora de emitir suas notas.</h2>
            <p>Configure produtos e resolva pendências com orientação da sua contabilidade.</p>
            <Galeria telas={telasFiscal} selo={seloFiscal} nome="Galeria de telas do módulo fiscal" />
          </div>
        </section>

        <section>
          <div className="wrap">
            <p className="eyebrow">Veja antes de contratar</p>
            <h2>Conheça as telas do sistema que você vai usar.</h2>
            <p className="image-hint">Explore a interface real em ambiente demonstrativo. Os valores exibidos nas telas não representam resultados de clientes.</p>
            <Galeria telas={telasSistema} selo={seloDemonstrativo} nome="Galeria de telas do sistema" />
          </div>
        </section>

        <section className="soft">
          <div className="wrap">
            <p className="eyebrow">Relacionamento de verdade</p>
            <h2>Atendimento próximo faz diferença.</h2>
            <p className="copy">Seu negócio tem suas particularidades. Por isso, a demonstração deve mostrar como a NuVixHub pode funcionar na sua rotina, sem prometer recursos que você não precisa.</p>
            <div className="proof v7audio" id="depoimento">
              <strong>Quem usa, conta como é</strong>
              <p>Ouça o relato de um cliente da Nuvix Hub.</p>
              {/* Arquivo original, sem recompressão: o volume é o da gravação. Só baixa ao tocar. */}
              <audio controls preload="none" src="/site/depoimento-cliente.mp3">Seu navegador não suporta áudio.</audio>
            </div>
          </div>
        </section>

        <span className="ancora" id="precos" />
        <section id="planos">
          <div className="wrap">
            <p className="eyebrow">Planos e preços</p>
            <h2>Investimento previsível para sua empresa.</h2>
            <div className="prices">
              <div className="price">
                <h3>Essencial</h3>
                <div className="amount">R$ 147,90 <small>/mês</small></div>
                <p>✓ Acesso às funcionalidades da plataforma</p>
                <p>✓ Até 50 notas fiscais por mês</p>
                <a className="btn outline" href={whatsapp("Olá! Tenho interesse no plano Essencial da Nuvix Hub.")}>Conhecer o Essencial</a>
              </div>
              <div className="price popular">
                <h3>Plus</h3>
                <div className="amount">R$ 199,90 <small>/mês</small></div>
                <p>✓ Acesso às mesmas funcionalidades</p>
                <p>✓ Emissão fiscal conforme condições contratuais do plano</p>
                <a className="btn" href={whatsapp("Olá! Tenho interesse no plano Plus da Nuvix Hub.")}>Conhecer o Plus</a>
              </div>
            </div>
          </div>
        </section>

        <section className="soft" id="duvidas">
          <div className="wrap">
            <p className="eyebrow">Perguntas frequentes</p>
            <h2>O que você precisa saber</h2>
            <details>
              <summary>Posso conhecer o sistema antes de contratar?</summary>
              <p>Sim. Solicite uma demonstração para avaliar se a NuVixHub atende à sua operação.</p>
            </details>
            <details>
              <summary>A NuVixHub emite nota fiscal de serviço?</summary>
              <p>Há suporte ao padrão nacional da NFS-e, conforme a compatibilidade da empresa e do município.</p>
            </details>
            <details>
              <summary>Já utilizo outro sistema. Consigo migrar?</summary>
              <p>A viabilidade de migração e importação dos dados deve ser avaliada conforme seu cenário.</p>
            </details>
          </div>
        </section>

        <span className="ancora" id="contato" />
        <section className="last" id="conversa">
          <div className="wrap">
            <p className="eyebrow">Vamos conversar?</p>
            <h2>Veja como a NuVixHub pode ajudar sua empresa.</h2>
            <p>Mostramos a plataforma e conversamos sobre o que você realmente precisa controlar. Sem compromisso de contratação nesta etapa.</p>
            <div className="actions" style={{ justifyContent: "center" }}>
              <a className="btn" href={demonstracao} rel="noopener noreferrer" target="_blank">Agendar demonstração ↗</a>
              <a className="btn outline" href={whatsapp("Olá! Vim pelo site da NuVixHub e quero conhecer o sistema.")} rel="noopener noreferrer" target="_blank">Conversar no WhatsApp ↗</a>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div className="footgrid">
            <div id="footbrand">
              <div className="brand"><Marca /></div>
              <p>Mais clareza para administrar sua empresa.</p>
              <p>CNPJ 69.406.137/0001-47</p>
            </div>
            <div>
              <h3>Atendimento</h3>
              <p><a href="mailto:thamirescaruzzo@nuvixhub.com.br">thamirescaruzzo@nuvixhub.com.br</a></p>
              <p><a href="https://wa.me/5511947460614">WhatsApp comercial</a></p>
            </div>
            <div>
              <h3>Informações legais</h3>
              <p><a href="/privacidade">Política de privacidade</a></p>
              <p><a href="/termos">Termos de uso</a></p>
              <p><BotaoPreferenciasCookies /></p>
            </div>
          </div>
          <div className="footbottom">© 2026 Nuvix Hub. Todos os direitos reservados.</div>
        </div>
      </footer>

      <aside aria-label="Contato comercial" className="mobile-cta">
        <a className="btn outline" href={demonstracao}>Agendar demo</a>
        <a className="btn whatsapp" href={whatsappDemonstracao}>Falar no WhatsApp</a>
      </aside>

      <ZoomImagens />
    </div>
  );
}

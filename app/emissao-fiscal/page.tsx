import type { Metadata } from "next";
import PlanCards from "../components/PlanCards";
import "../v7.css";

export const metadata: Metadata = {
  title: "Emissão de NF-e, NFC-e e NFS-e Nacional | Nuvix Hub",
  description: "Conheça a emissão de NF-e, NFC-e, NFS-e Nacional, CT-e e MDF-e no Nuvixhub Fiscal e agende uma demonstração.",
  alternates: { canonical: "/emissao-fiscal" },
};

const contato = "https://wa.me/5511947460614?text=Ol%C3%A1%21%20Quero%20conhecer%20a%20emiss%C3%A3o%20fiscal%20da%20Nuvixhub.";

export default function EmissaoFiscalPage() {
  return (
    <main className="v7">
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <a href="/">Voltar para a Nuvix Hub</a>
            <p className="eyebrow">Nuvixhub Fiscal</p>
            <h1>Emita e acompanhe seus documentos fiscais em um só lugar</h1>
            <p className="lead">Emita NF-e com envio direto à SEFAZ, NFC-e para vendas ao consumidor e NFS-e pelo padrão nacional. Consulte a compatibilidade da sua operação para CT-e e MDF-e.</p>
            <div className="actions">
              <a className="btn" href={contato}>Ver emissão pelo WhatsApp</a>
              <a className="btn outline" href="#planos">Ver planos</a>
            </div>
          </div>
          <figure>
            <img src="/site/fiscal-rejeicoes-800.webp" alt="Tela de acompanhamento de rejeições da Nuvix Hub" width={800} height={500} style={{ width: "100%", height: "auto" }} />
            <figcaption>Tela real com dados demonstrativos de uma empresa fictícia.</figcaption>
          </figure>
        </div>
      </section>
      <section className="soft">
        <div className="wrap">
          <h2>NFS-e Nacional para prestadores de serviço</h2>
          <p>Prestadores MEI ou do Simples Nacional podem consultar a compatibilidade da empresa e do município. A emissão segue o padrão nacional. Escritórios contábeis podem solicitar uma demonstração para avaliar a operação com vários CNPJs.</p>
          <h2>Como resolver uma rejeição?</h2>
          <ol>
            <li>Consulte o motivo indicado no retorno da nota.</li>
            <li>Corrija os dados da nota ou do cadastro.</li>
            <li>Reenvie e acompanhe o novo status.</li>
          </ol>
        </div>
      </section>
      <section id="planos">
        <div className="wrap">
          <h2>Planos e preços</h2>
          <PlanCards />
          <p><a href="/planos">Comparar planos</a></p>
        </div>
      </section>
    </main>
  );
}

import type { Metadata } from "next";
import { plans } from "../components/PlanCards";
import "../v7.css";

export const metadata: Metadata = {
  title: "Planos e preços do ERP | Nuvix Hub",
  description: "Compare Essencial e Plus da Nuvix Hub. Veja mensalidades, condições de emissão fiscal e como agendar uma demonstração do ERP.",
  alternates: { canonical: "/planos" },
  openGraph: { url: "/planos", title: "Planos e preços | Nuvix Hub" },
};

export default function PlanosPage() {
  return (
    <main className="v7">
      <section>
        <div className="wrap">
          <a href="/">Voltar para a Nuvix Hub</a>
          <p className="eyebrow">Planos e preços</p>
          <h1>Planos da Nuvix Hub</h1>
          <p>Compare as mensalidades e as condições de emissão fiscal.</p>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Informação</th>
                  {plans.map((plan) => <th key={plan.name} scope="col">{plan.name}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Mensalidade</th>
                  {plans.map((plan) => <td key={plan.name}>{plan.price} / mês</td>)}
                </tr>
                <tr>
                  <th scope="row">Emissão fiscal</th>
                  {plans.map((plan) => <td key={plan.name}>{plan.fiscal}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <h2>Qual plano atende à minha loja?</h2>
          <p>A Nuvix Hub oferece vendas, PDV, estoque, financeiro e emissão de NF-e conforme a compatibilidade da operação. Na demonstração, informe seus canais de venda e o volume mensal de notas para confirmar a cobertura do plano.</p>
          <a className="btn" href="https://tally.so/r/Bz5ERA">Agendar demonstração</a>
        </div>
      </section>
    </main>
  );
}

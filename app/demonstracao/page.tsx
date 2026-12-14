import type { Metadata } from "next";
import Form from "./form";
import "../v7.css";

const title = "Demonstração gratuita do ERP | Nuvix Hub";
const description = "ERP para pequenas empresas com emissão de NF-e e NFC-e direta com a SEFAZ, estoque e financeiro. Planos a partir de R$ 147,90 por mês.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://nuvixhub.com.br/demonstracao" },
  openGraph: { title, description, url: "https://nuvixhub.com.br/demonstracao", locale: "pt_BR", type: "website" },
};

export default function Page() {
  return <Form />;
}

import type { Metadata } from "next";
import Diagnostic from "./diagnostic";

const title = "Diagnóstico Empresarial Gratuito | Nuvix Hub";
const description = "Responda 7 perguntas rápidas e descubra os pontos cegos da sua gestão.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://nuvixhub.com.br/diagnostico" },
  openGraph: { title, description, url: "https://nuvixhub.com.br/diagnostico", locale: "pt_BR", type: "website" },
};

export default function Page() {
  return <Diagnostic />;
}

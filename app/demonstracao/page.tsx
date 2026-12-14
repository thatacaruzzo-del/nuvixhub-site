"use client";

import { useEffect, useRef } from "react";
import { conversion } from "../components/commercial";

export default function Demonstracao() {
  const frame = useRef<HTMLIFrameElement>(null);
  const submitted = useRef(false);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (submitted.current || event.origin !== "https://tally.so" ||
          !frame.current || event.source !== frame.current.contentWindow) return;
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data?.event !== "Tally.FormSubmitted" || data.payload?.formId !== "Bz5ERA") return;
        submitted.current = true;
        conversion("demo");
      } catch { /* Ignorar mensagens não relacionadas ao envio. */ }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  return (
    <main className="wrap" style={{ maxWidth: 790, paddingBlock: 28 }}>
      <a href="/">← NuVixHub</a>
      <h2>Solicite uma demonstração gratuita</h2>
      <p>Conheça a emissão fiscal, o estoque e o financeiro. Planos a partir de R$ 147,90/mês.</p>
      <iframe ref={frame} title="Solicitação de demonstração" src="https://tally.so/embed/Bz5ERA?hideTitle=1"
        style={{ width: "100%", border: 0, height: "70vh" }} referrerPolicy="no-referrer" />
      <p><a href="https://tally.so/r/Bz5ERA">Abrir formulário diretamente</a> · <a href="https://wa.me/5511947460614">Conversar pelo WhatsApp</a></p>
    </main>
  );
}

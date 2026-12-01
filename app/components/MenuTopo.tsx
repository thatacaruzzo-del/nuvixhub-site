"use client";

import { useState } from "react";

const links = [
  ["#solucoes", "Soluções"],
  ["#fiscal", "Emissão fiscal"],
  ["#planos", "Planos"],
  ["#duvidas", "Dúvidas"],
  ["https://nuvix-os-v2.vercel.app", "Entrar"],
] as const;

export default function MenuTopo() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <nav className={aberto ? "nav open" : "nav"} id="nav">
        {links.map(([href, texto]) => (
          <a key={href} href={href} onClick={() => setAberto(false)}>{texto}</a>
        ))}
      </nav>
      <a className="btn" href="#conversa">Conhecer o sistema</a>
      <button
        type="button"
        id="menu"
        aria-controls="nav"
        aria-expanded={aberto}
        aria-label={aberto ? "Fechar menu" : "Abrir menu"}
        onClick={() => setAberto((v) => !v)}
      >
        ☰
      </button>
    </>
  );
}

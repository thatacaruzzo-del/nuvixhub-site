"use client";

import { useEffect, useRef, useState } from "react";

// Um único <dialog> atende todas as capturas (links com a classe "zoom"). Sem
// JavaScript o link continua funcionando: abre a imagem em tamanho original.
export default function ZoomImagens() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [imagem, setImagem] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    function abrir(e: MouseEvent) {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest<HTMLAnchorElement>("a.zoom");
      if (!link) return;
      e.preventDefault();
      setImagem({ src: link.href, alt: link.querySelector("img")?.alt ?? "" });
      dialogo.current?.showModal();
    }
    document.addEventListener("click", abrir);
    return () => document.removeEventListener("click", abrir);
  }, []);

  return (
    <dialog
      id="v7zoom"
      ref={dialogo}
      aria-label="Imagem ampliada"
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      onClose={() => setImagem(null)}
    >
      <button type="button" aria-label="Fechar imagem" onClick={() => dialogo.current?.close()}>Fechar ×</button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {imagem && <img src={imagem.src} alt={imagem.alt} />}
    </dialog>
  );
}

"use client";

import { conversion } from "../components/commercial";
import Image from "next/image";
import { track } from "@vercel/analytics";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { COOKIE_CONSENT_KEY, OPEN_COOKIE_PREFS_EVENT } from "../components/CookieConsent";
import { campaignKeys, normalizePhone, questions, result, whatsappUrl } from "./questionario";
import styles from "./diagnostic.module.css";

type EventName = "DiagnosticStart" | "DiagnosticComplete" | "Lead" | "DiagnosticWhatsAppClick";

function measure(event: EventName) {
  track(event);
  try {
    if (localStorage.getItem(COOKIE_CONSENT_KEY) !== "accepted") return;
    const pixel = (window as Window & { fbq?: (...args: string[]) => void }).fbq;
    pixel?.(event === "Lead" ? "track" : "trackCustom", event);
  } catch {
    // A indisponibilidade de armazenamento não impede o diagnóstico.
  }
}

export default function Diagnostic() {
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<number[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "saved">("idle");
  const [error, setError] = useState("");
  const [campaign, setCampaign] = useState<Record<string, string>>({});
  const [challenge, setChallenge] = useState("");
  const challengeRequest = useRef<Promise<string> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const measuredCompletion = useRef(false);
  const sending = useRef(false);
  const data = questions(answers[0]);
  const complete = step === data.length;
  const saved = status === "saved";
  const summary = complete && saved ? result(answers) : null;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCampaign(Object.fromEntries(campaignKeys.flatMap(key => {
      const value = params.get(key);
      return value ? [[key, value.slice(0, 200)]] : [];
    })));
  }, []);

  useEffect(() => {
    if (step >= 0) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [step, saved]);

  function requestChallenge() {
    const request = fetch("/api/diagnostico", { cache: "no-store" }).then(async response => {
      if (!response.ok) return "";
      const body = await response.json();
      return typeof body.challenge === "string" ? body.challenge : "";
    }).catch(() => "");
    challengeRequest.current = request;
    void request.then(setChallenge);
    return request;
  }

  function start() {
    void requestChallenge();
    measure("DiagnosticStart");
    setStep(0);
  }

  function answer(option: number) {
    const next = [...answers];
    next[step] = option;
    setAnswers(next);
    if (step === data.length - 1 && !measuredCompletion.current) {
      measuredCompletion.current = true;
      measure("DiagnosticComplete");
    }
    setStep(step + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || status === "saved") return;
    const form = new FormData(event.currentTarget);
    const phone = normalizePhone(String(form.get("phone") ?? ""));
    const name = String(form.get("name") ?? "").trim();
    if (name.length < 2 || !phone || form.get("consent") !== "on") {
      setError("Informe seu nome, um WhatsApp com DDD e autorize o contato para continuar.");
      return;
    }
    sending.current = true;
    setStatus("sending");
    setError("");
    try {
      const token = challenge || await (challengeRequest.current ?? requestChallenge());
      const response = await fetch("/api/diagnostico", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers, name, phone, email: form.get("email"), company: form.get("company"),
          website: form.get("website"),
          consent: true, campaign, challenge: token,
        }),
      });
      const payload = await response.json();
      if (response.ok && payload.saved === true) {
        setStatus("saved");
        if (payload.created === true) {
          conversion("lead");
          measure("Lead");
        }
        return;
      }
      if (response.status === 422) void requestChallenge();
      setError(payload.message || "Não foi possível enviar. Tente novamente.");
    } catch {
      setError("Não foi possível enviar. Tente novamente.");
    } finally {
      sending.current = false;
      setStatus(current => current === "saved" ? current : "idle");
    }
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <a href="/" className={styles.brand}>
          <Image src="/nuvixhub-icone.png" width={36} height={36} alt="" />
          Nuvix Hub
        </a>
      </header>
      <main className={styles.main}>
        {step === -1 && <section className={styles.intro}>
          <h1>Descubra em 3 minutos o que está travando o lucro da sua empresa.</h1>
          <p>Responda 7 perguntas rápidas e descubra os pontos cegos da sua gestão.</p>
          <button type="button" className={styles.primary} onClick={start}>Começar diagnóstico gratuito</button>
        </section>}
        {step >= 0 && !complete && <section className={styles.card}>
          <p className={styles.progressText}>Pergunta {step + 1} de {data.length}</p>
          <progress className={styles.progress} max={data.length} value={step + 1} aria-label="Progresso do diagnóstico" />
          <h2 ref={heading} tabIndex={-1}>{data[step].title}</h2>
          <div className={styles.options}>
            {data[step].options.map((option, index) => (
              <button key={option} type="button" aria-pressed={answers[step] === index} onClick={() => answer(index)}>
                {option}<span aria-hidden="true">›</span>
              </button>
            ))}
          </div>
          <button type="button" className={styles.back} onClick={() => setStep(step - 1)}>← Voltar</button>
        </section>}
        {complete && status !== "saved" && <section className={styles.contact}>
          <h2 ref={heading} tabIndex={-1}>Suas respostas estão prontas</h2>
          <p>Informe seu nome e WhatsApp para ver seu diagnóstico aqui na página.</p>
          <form onSubmit={submit} className={styles.form}>
            <label>Nome <input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label>
            <label>Empresa <span>(opcional)</span><input name="company" autoComplete="organization" maxLength={160} /></label>
            <label>WhatsApp <input name="phone" autoComplete="tel" type="tel" placeholder="(11) 99999-9999" maxLength={30} required /></label>
            <label>E-mail <span>(opcional)</span><input name="email" autoComplete="email" type="email" maxLength={254} /></label>
            <div hidden><label>Site <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <label className={styles.consent}><input type="checkbox" name="consent" required />
              <span>Autorizo a Nuvixhub a usar meus dados e respostas para entrar em contato pelo WhatsApp sobre o diagnóstico e suas soluções comerciais. Posso retirar meu consentimento pelos canais da <a href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a>.</span>
            </label>
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <button type="submit" className={styles.primary} disabled={status === "sending"}>{status === "sending" ? "Enviando…" : "Ver meu diagnóstico"}</button>
          </form>
          <button type="button" className={styles.back} disabled={status === "sending"} onClick={() => {
            setError("");
            setStep(data.length - 1);
          }}>← Voltar à última pergunta</button>
        </section>}
        {summary && <div className={styles.result}>
          <section className={styles.card}>
            <p className={styles.progressText}>{summary.segment}</p>
            <h2 ref={heading} tabIndex={-1}>{summary.classification}</h2>
            <p className={styles.score}>{summary.score}<span> / 10</span></p>
            <progress className={styles.progress} max={10} value={summary.score} aria-label="Pontuação de gestão" />
            <h3>Dificuldades e recomendações</h3>
            {summary.difficulties.length ? <ul className={styles.details}>
              {summary.difficulties.map(item => <li key={item.title}><strong>{item.title}</strong><p>{item.advice}</p></li>)}
            </ul> : <p>Suas respostas indicam que os controles avaliados estão bem estruturados. Revise os indicadores mês a mês para acompanhar o crescimento.</p>}
            <h3>Como a Nuvixhub pode ajudar</h3>
            {summary.difficulties.length ? <ul className={styles.products}>
              {summary.difficulties.map(item => <li key={item.product}>{item.product}</li>)}
            </ul> : <p>Centralize indicadores, financeiro e rotinas da operação para acompanhar sua evolução em um só lugar.</p>}
          </section>
          <section className={styles.contact}>
            <h2>Quer conversar sobre o resultado?</h2>
            <a className={styles.whatsapp} href={whatsappUrl(summary)} target="_blank" rel="noopener noreferrer" onClick={() => measure("DiagnosticWhatsAppClick")}>Conversar pelo WhatsApp</a>
          </section>
        </div>}
      </main>
      <footer className={styles.footer}>
        <a href="/privacidade">Privacidade</a>
        <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_PREFS_EVENT))}>Preferências de cookies</button>
      </footer>
    </div>
  );
}

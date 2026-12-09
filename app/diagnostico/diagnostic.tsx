"use client";

import Image from "next/image";
import { track } from "@vercel/analytics";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { COOKIE_CONSENT_KEY, OPEN_COOKIE_PREFS_EVENT } from "../components/CookieConsent";
import { campaignKeys, normalizePhone, questions, result, whatsappUrl } from "./questionario";
import styles from "./diagnostic.module.css";

const preview = process.env.NEXT_PUBLIC_VERCEL_ENV !== "production";
const draftKey = "nuvix-diagnostic-v2";
type EventName = "DiagnosticStart" | "DiagnosticComplete" | "Lead" | "DiagnosticWhatsAppClick";

function measure(event: EventName) {
  if (preview) return;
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
  const [ready, setReady] = useState(false);
  const [contact, setContact] = useState({name:"",phone:"",email:"",consent:false});
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<number[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "saved">("idle");
  const [error, setError] = useState("");
  const [campaign, setCampaign] = useState<Record<string, string>>({});
  const [challenge, setChallenge] = useState("");
  const challengeRequest = useRef<Promise<string> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const measuredCompletion = useRef(false);
  const funnelId = useRef("");
  const lastStep = useRef("");
  const sending = useRef(false);
  const data = questions(answers[0]);
  const complete = step === data.length;
  const saved = status === "saved";
  const summary = complete && saved ? result(answers) : null;

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.answers) && Number.isInteger(d.step) && d.step >= -1 && d.step <= 7 && d.answers.every((v: unknown,i: number) => Number.isInteger(v) && Number(v)>=0 && Number(v)<(questions(d.answers[0])[i]?.options.length ?? 0)) && d.answers.length >= Math.max(0,d.step)) {
          setAnswers(d.answers); setStep(d.step);
          if (d.contact) setContact(d.contact);
          if (d.saved && d.step === 7) setStatus("saved");
          if (d.campaign) setCampaign(d.campaign);
        }
      }
    } catch {}
    try {
      funnelId.current = sessionStorage.getItem("nuvix-funnel-v2") || crypto.randomUUID();
      sessionStorage.setItem("nuvix-funnel-v2", funnelId.current);
    } catch { funnelId.current = crypto.randomUUID(); }
    setReady(true);
    const params = new URLSearchParams(window.location.search);
    const incoming = Object.fromEntries(campaignKeys.flatMap(key => {
      const value = params.get(key);
      return value ? [[key, value.slice(0, 200)]] : [];
    }));
    if (Object.keys(incoming).length) setCampaign(incoming);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { sessionStorage.setItem(draftKey, JSON.stringify({step,answers,contact: saved ? undefined : contact,campaign,saved})); } catch {}
  }, [ready,step,answers,contact,campaign,saved]);
  useEffect(() => {
    if (!ready) return;
    const stage = saved ? "result" : step < 0 ? "intro" : complete ? "contact" : String(step+1);
    if (lastStep.current === stage) return;
    lastStep.current = stage;
    if (!preview) track("DiagnosticStep", {step: stage, funnel: funnelId.current});
  }, [ready,step,saved,complete]);
  useEffect(() => {
    if (step >= 0) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [step, saved]);

  useEffect(() => {
    if (!ready || preview) return;
    const exit = (event: PageTransitionEvent) => {
      if (!saved && !event.persisted && lastStep.current) {
        track("DiagnosticExit", {step: lastStep.current, funnel: funnelId.current});
      }
    };
    window.addEventListener("pagehide", exit);
    return () => window.removeEventListener("pagehide", exit);
  }, [ready,saved]);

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
    if (step === 0 && next[0] !== option) next.length = 0;
    next[step] = option;
    if (!preview) track("DiagnosticAnswer", {step: String(step+1), funnel: funnelId.current});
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
    if (!preview) track("DiagnosticSubmitAttempt", {funnel: funnelId.current, step:"contact"});
    const form = new FormData(event.currentTarget);
    const phone = normalizePhone(String(form.get("phone") ?? ""));
    const name = String(form.get("name") ?? "").trim();
    if (name.length < 2 || !phone || form.get("consent") !== "on") {
      if (!preview) track("DiagnosticSubmitError", {code:"validation", funnel: funnelId.current, step:"contact"});
      setError("Informe seu nome, um WhatsApp com DDD e autorize o contato para continuar.");
      return;
    }
    sending.current = true;
    setStatus("sending");
    setError("");
    try {
      let token = challenge || await (challengeRequest.current ?? requestChallenge());
      let response: Response | undefined;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          response = await fetch("/api/diagnostico", {
        signal: AbortSignal.timeout(12000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers, name, phone, email: form.get("email"), company: "",
          website: form.get("website"),
          consent: true, campaign, challenge: token,
        }),
          });
          if (response.status === 422 && attempt < 2) {
            token = await requestChallenge();
            await new Promise(resolve => setTimeout(resolve, 2100));
            continue;
          }
          if (response.status < 500) break;
        } catch { response = undefined; }
        if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
      }
      if (!response) throw new Error("network");
      const payload = await response.json();
      if (response.ok && payload.saved === true) {
        setStatus("saved");
        if (payload.created === true) measure("Lead");
        return;
      }
      if (!preview) track("DiagnosticSubmitError", {code: String(response.status), funnel: funnelId.current, step: "contact"});
      if (response.status === 422) void requestChallenge();
      setError(payload.message || "Não foi possível enviar. Tente novamente.");
    } catch {
      if (!preview) track("DiagnosticSubmitError", {code:"network", funnel: funnelId.current, step: "contact"});
      setError("Não foi possível enviar. Seus dados foram preservados. Tente novamente.");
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
          <h1>Descubra onde sua gestão pode melhorar em 3 minutos.</h1>
          <p>Responda 7 perguntas e receba recomendações para o seu segmento. Gratuito e sem compromisso.</p>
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
          <p>Falta só seu contato para liberar o resultado gratuito.</p>
          <form onSubmit={submit} className={styles.form}>
            <label>Nome <input value={contact.name} onChange={e=>setContact(c=>({...c,name:e.target.value}))} name="name" autoComplete="name" required minLength={2} maxLength={120} /></label>
            <label>WhatsApp <input value={contact.phone} onChange={e=>setContact(c=>({...c,phone:e.target.value}))} name="phone" autoComplete="tel" type="tel" placeholder="(11) 99999-9999" maxLength={30} required /></label>
            <label>E-mail <span>(opcional)</span><input value={contact.email} onChange={e=>setContact(c=>({...c,email:e.target.value}))} name="email" autoComplete="email" type="email" maxLength={254} /></label>
            <div hidden><label>Site <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <label className={styles.consent}><input checked={contact.consent} onChange={e=>setContact(c=>({...c,consent:e.target.checked}))} type="checkbox" name="consent" required />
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

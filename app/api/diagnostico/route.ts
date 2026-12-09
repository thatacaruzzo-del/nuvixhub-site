import { createHmac, timingSafeEqual } from "node:crypto";
import { campaignKeys, normalizePhone, questions, result, validAnswers } from "../../diagnostico/questionario";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const maxBodyBytes = 8192;
const noCache = { "Cache-Control": "no-store" };

function json(body: object, status = 200) {
  return Response.json(body, { status, headers: noCache });
}

function signature(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function validChallenge(secret: string, token: unknown) {
  if (typeof token !== "string" || !/^\d{13}\.[a-f0-9]{64}$/.test(token)) return false;
  const [issuedAt, signed] = token.split(".");
  const elapsed = Date.now() - Number(issuedAt);
  return elapsed >= 2000 && elapsed <= 60 * 60 * 1000 &&
    timingSafeEqual(Buffer.from(signed), Buffer.from(signature(secret, `challenge:${issuedAt}`)));
}

export function GET() {
  const secret = (process.env.VERCEL_ENV === "production" ? process.env.DIAGNOSTIC_INGEST_SECRET : process.env.DIAGNOSTIC_TEST_INGEST_SECRET);
  if (!secret) return json({}, 503);
  const issuedAt = Date.now();
  return json({ challenge: `${issuedAt}.${signature(secret, `challenge:${issuedAt}`)}` });
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0;
  let content = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(content + decoder.decode());
    bytes += value.byteLength;
    if (bytes > maxBodyBytes) {
      await reader.cancel();
      return null;
    }
    content += decoder.decode(value, { stream: true });
  }
}

function textField(value: unknown, maximum: number) {
  if (typeof value !== "string" || value.length > maximum || /[\u0000-\u001f\u007f]/.test(value)) return null;
  return value.trim();
}

export async function POST(request: Request) {
  const secret = process.env.VERCEL_ENV === "production" ? process.env.DIAGNOSTIC_INGEST_SECRET : process.env.DIAGNOSTIC_TEST_INGEST_SECRET;
  const key = process.env.VERCEL_ENV === "production" ? process.env.DIAGNOSTIC_SUPABASE_KEY : process.env.DIAGNOSTIC_TEST_SUPABASE_KEY;
  const url = process.env.VERCEL_ENV === "production" ? process.env.DIAGNOSTIC_SUPABASE_URL : process.env.DIAGNOSTIC_TEST_SUPABASE_URL;
  const unavailable = "Não foi possível registrar sua solicitação. Tente novamente.";
  if (!secret || !key || !url) return json({ message: unavailable }, 503);
  const origin = request.headers.get("origin");
  const expectedOrigin = new URL(request.url).origin;
  if (origin !== expectedOrigin || !request.headers.get("content-type")?.startsWith("application/json")) {
    return json({ message: "Solicitação inválida." }, 403);
  }

  const body = await readBody(request).catch(() => null);
  const name = textField(body?.name, 120);
  const email = textField(body?.email ?? "", 254);
  const company = textField(body?.company ?? "", 160);
  const phone = typeof body?.phone === "string" && body.phone.length <= 30 && normalizePhone(body.phone);
  if (!name || name.length < 2 || company === null || !phone || email === null ||
      (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || body.consent !== true ||
      body.website !== "" || !validAnswers(body.answers)) {
    return json({ message: "Confira os dados e o consentimento antes de enviar." }, 400);
  }
  if (!validChallenge(secret, body.challenge)) {
    return json({ message: "A validação do formulário foi renovada. Tente enviar novamente em instantes." }, 422);
  }

  const summary = result(body.answers);
  const campaign = Object.fromEntries(campaignKeys.flatMap(key => {
    const value = textField(body.campaign?.[key], 200);
    return value ? [[key, value]] : [];
  }));
  const metadata = {
    respostas: questions(body.answers[0]).map(({ title, options }, index) => ({
      pergunta: title, resposta: options[body.answers[index]],
    })),
    email_contato: email || null,
    pontuacao: summary.score,
    versao_pontuacao: "v2",
    dificuldades: summary.difficulties.map(({ title }) => title),
    volume_mensal: summary.volume,
    utm: campaign,
    consentimento: { contato_comercial: true, versao: "diagnostico-v2", registrado_em: new Date().toISOString() },
  };

  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "unknown";
  const rateKey = signature(secret, `rate:${new Date().toISOString().slice(0, 10)}:${ip}`);
  try {
    const response = await fetch(new URL("/rest/v1/rpc/registrar_lead_diagnostico", url), {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        p_secret: secret, p_rate_key: rateKey, p_name: name, p_company: company,
        p_phone: phone, p_segment: summary.segment, p_metadata: metadata,
      }),
    });
    if (!response.ok) return json({ message: unavailable }, 503);
    const outcome = await response.json();
    if (outcome === "rate_limit") return json({ message: "Limite de envios atingido. Volte mais tarde." }, 429);
    if (outcome === "created" || outcome === "duplicate") {
      return json({ saved: true, created: outcome === "created" }, outcome === "created" ? 201 : 200);
    }
  } catch {
    // A interface só confirma quando o banco confirma a gravação.
  }
  return json({ message: unavailable }, 503);
}

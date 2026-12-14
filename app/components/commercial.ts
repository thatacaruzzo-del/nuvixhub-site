import { COOKIE_CONSENT_KEY } from "./CookieConsent";

const labels = {
  whatsapp: process.env.NEXT_PUBLIC_ADS_WHATSAPP_LABEL,
  demo: process.env.NEXT_PUBLIC_ADS_DEMO_LABEL,
  lead: process.env.NEXT_PUBLIC_ADS_LEAD_LABEL,
};

type TagWindow = Window & { gtag?: (...args: unknown[]) => void };

export function allowed() {
  try { return localStorage.getItem(COOKIE_CONSENT_KEY) === "accepted"; }
  catch { return false; }
}

export function conversion(action: keyof typeof labels) {
  if (!allowed()) return;
  const id = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  const label = labels[action];
  if (!id || !/^AW-\d+$/.test(id) || !label || !/^[\w-]+$/.test(label)) return;
  if (Object.values(labels).filter(value => value === label).length !== 1) return;
  try {
    (window as TagWindow).gtag?.("event", "conversion", { send_to: id + "/" + label, transport_type: "beacon" });
  } catch { /* Falhas da tag não interrompem o atendimento. */ }
}

export function commercialClick(event: MouseEvent) {
  if (!event.isTrusted || event.defaultPrevented || !(event.target instanceof Element)) return;
  const link = event.target.closest("a");
  if (!link || link.origin !== "https://wa.me" || link.pathname !== "/5511947460614") return;
  conversion("whatsapp");
}

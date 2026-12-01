"use client";

import { OPEN_COOKIE_PREFS_EVENT } from "./CookieConsent";

export default function BotaoPreferenciasCookies() {
  return (
    <button type="button" className="linklike" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_PREFS_EVENT))}>
      Preferências de cookies
    </button>
  );
}

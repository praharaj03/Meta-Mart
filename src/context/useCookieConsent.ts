"use client";
import { useSyncExternalStore } from "react";
export type ConsentState = {
  decided: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
};
const DEFAULT: ConsentState = {
  decided: false,
  functional: true,
  analytics: false,
  marketing: false,
};
const subscribe = (notify: () => void) => {
  window.addEventListener("metamart-consent", notify);
  return () => window.removeEventListener("metamart-consent", notify);
};
const snapshot = () =>
  document.cookie.match(/(?:^|; )mm_cookie_consent=([^;]*)/)?.[1] || "";
function save(analytics: boolean, marketing: boolean) {
  const state = { decided: true, functional: true, analytics, marketing };
  document.cookie = `mm_cookie_consent=${encodeURIComponent(JSON.stringify(state))}; max-age=31536000; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  window.dispatchEvent(new Event("metamart-consent"));
}
export function useCookieConsent() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  let consent = DEFAULT;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw));
    consent = {
      decided: parsed.decided === true,
      functional: true,
      analytics: parsed.analytics === true,
      marketing: parsed.marketing === true,
    };
  } catch {}
  return {
    consent,
    acceptAll: () => save(true, true),
    rejectAll: () => save(false, false),
    saveCustom: save,
    resetConsent: () => {
      document.cookie = "mm_cookie_consent=; max-age=0; path=/";
      window.dispatchEvent(new Event("metamart-consent"));
    },
  };
}

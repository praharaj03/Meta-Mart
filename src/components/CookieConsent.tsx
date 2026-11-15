"use client";
import { useEffect, useState } from "react";
import { useCookieConsent } from "@/context/useCookieConsent";
import { useHydrated } from "@/context/useBrowserStorage";
import Modal from "./Modal";
export default function CookieConsent() {
  const { consent, acceptAll, rejectAll, saveCustom } = useCookieConsent();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  useEffect(() => {
    const show = () => {
      setAnalytics(consent.analytics);
      setMarketing(consent.marketing);
      setOpen(true);
    };
    window.addEventListener("metamart-cookie-settings", show);
    return () => window.removeEventListener("metamart-cookie-settings", show);
  }, [consent.analytics, consent.marketing]);
  const closeSave = (fn: () => void) => {
    fn();
    setOpen(false);
  };
  return (
    <>
      {hydrated && !consent.decided && !open && (
        <aside
          aria-label="Cookie preferences"
          className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-3xl panel p-4 shadow-2xl"
        >
          <div className="flex flex-wrap items-center gap-4">
            <p className="text-xs muted flex-1 basis-64 leading-6">
              We use essential storage for your cart and sign-in. Optional
              analytics and marketing are off until you choose.
            </p>
            <button
              className="button-secondary text-xs px-3"
              onClick={rejectAll}
            >
              Essential only
            </button>
            <button
              className="button-primary text-xs px-3"
              onClick={() => setOpen(true)}
            >
              Preferences
            </button>
          </div>
        </aside>
      )}
      {open && (
        <Modal title="Cookie preferences" onClose={() => setOpen(false)}>
          <p className="muted text-sm leading-7 mb-5">
            Essential storage keeps your cart and session working. No analytics
            or advertising trackers are currently installed.
          </p>
          <label className="flex items-center justify-between gap-4 panel p-4 mb-3">
            <span>
              Essential <small className="muted block">Always required</small>
            </span>
            <input
              type="checkbox"
              checked
              disabled
              aria-label="Essential storage, always enabled"
            />
          </label>
          <label className="flex items-center justify-between gap-4 panel p-4 mb-3">
            <span>Analytics</span>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
            />
          </label>
          <label className="flex items-center justify-between gap-4 panel p-4 mb-5">
            <span>Marketing</span>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              className="button-secondary"
              onClick={() => closeSave(rejectAll)}
            >
              Reject optional
            </button>
            <button
              className="button-primary"
              onClick={() => closeSave(() => saveCustom(analytics, marketing))}
            >
              Save choices
            </button>
            <button
              className="button-secondary"
              onClick={() => closeSave(acceptAll)}
            >
              Accept all
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

"use client";
import { FormEvent, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { fetchJSON, jsonRequest } from "@/lib/client";
import { SUPPORT_EMAIL } from "@/lib/store";
export default function ContactPage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const data = Object.fromEntries(new FormData(form));
      await fetchJSON("/api/complaints", jsonRequest(data));
      setMessage(
        "Your message has been saved. Our team will respond by email.",
      );
      form.reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send your message");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <p className="eyebrow text-xs text-emerald-300">Here to help</p>
        <h1 className="text-4xl sm:text-5xl font-bold mt-3">Let’s talk.</h1>
        <div className="grid md:grid-cols-[.8fr_1.2fr] gap-10 mt-10">
          <section>
            <h2 className="text-xl font-bold">Questions about your order?</h2>
            <p className="muted mt-4 leading-8">
              Tell us what you need help with. For an existing order, include
              its reference in your message. Please never send card details or
              passwords.
            </p>
            <a
              className="text-emerald-300 mt-6 inline-block break-all"
              href={`mailto:${SUPPORT_EMAIL}`}
            >
              {SUPPORT_EMAIL}
            </a>
            <div className="panel p-5 mt-8">
              <h3 className="font-semibold">Delivery & returns</h3>
              <p className="muted text-sm leading-7 mt-3">
                Standard delivery usually takes 3–7 business days. Request
                eligible returns within 30 days of recorded delivery.
              </p>
            </div>
          </section>
          <form onSubmit={submit} className="panel p-5 sm:p-7 space-y-5">
            {[
              ["name", "Your name", "text", 120],
              ["email", "Email address", "email", 254],
              ["subject", "Subject", "text", 200],
            ].map(([name, label, type, max]) => (
              <div key={name}>
                <label className="field-label" htmlFor={String(name)}>
                  {label}
                </label>
                <input
                  className="field"
                  id={String(name)}
                  name={String(name)}
                  type={String(type)}
                  required
                  maxLength={Number(max)}
                  autoComplete={
                    name === "name"
                      ? "name"
                      : name === "email"
                        ? "email"
                        : "off"
                  }
                />
              </div>
            ))}
            <div>
              <label className="field-label" htmlFor="message">
                Your message
              </label>
              <textarea
                className="field min-h-40"
                id="message"
                name="message"
                required
                minLength={10}
                maxLength={5000}
              />
            </div>
            <button disabled={busy} className="button-primary">
              {busy ? "Sending…" : "Send message"}
            </button>
            {message && (
              <p role="status" className="success text-sm">
                {message}
              </p>
            )}
            {error && (
              <p role="alert" className="error text-sm">
                {error}
              </p>
            )}
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}

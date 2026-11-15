"use client";
import { useState } from "react";
import Link from "next/link";
import { fetchJSON, jsonRequest } from "@/lib/client";
export default function ConfirmSubscription() {
  const [message, setMessage] = useState(
    "Confirm that you want to receive MetaMart product updates.",
  );
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <main id="main-content" className="page-shell grid place-items-center">
      <section className="panel max-w-lg p-8">
        <h1 className="text-2xl font-bold mb-4">Confirm your subscription</h1>
        <p role="status" className="muted">
          {message}
        </p>
        {!done && (
          <button
            className="button-primary mt-6"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await fetchJSON(
                  "/api/newsletter/confirm",
                  jsonRequest({
                    token: new URLSearchParams(location.search).get("token"),
                  }),
                );
                setMessage("You’re subscribed. Thank you!");
                setDone(true);
              } catch (e) {
                setMessage(
                  e instanceof Error ? e.message : "Unable to confirm",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Confirming…" : "Confirm subscription"}
          </button>
        )}
        <Link href="/shop" className="button-secondary ml-3 mt-6">
          Visit shop
        </Link>
      </section>
    </main>
  );
}

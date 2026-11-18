"use client";

import { HandleSSOCallback } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getAuthRedirect } from "@/lib/auth-redirect";
import styles from "./auth.module.css";

export default function SSOCallback({ redirectUrl }: { redirectUrl?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const destination = getAuthRedirect(redirectUrl);
  const query = `continue=true&redirect_url=${encodeURIComponent(destination)}`;

  return (
    <>
      <p className={styles.kicker}>JUST A MOMENT</p>
      <h1 className={styles.title}>Getting you settled.</h1>
      <p className={styles.description}>
        We&apos;re securely connecting your Google account to MetaMart.
      </p>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : (
        <p className={styles.notice} role="status">
          Finishing sign-in…
        </p>
      )}
      <HandleSSOCallback
        navigateToApp={({ session, decorateUrl }) => {
          if (session.currentTask) {
            setError(
              "Your account needs an additional setup step. Please contact us for help completing it.",
            );
            return;
          }
          window.location.assign(decorateUrl(destination));
        }}
        navigateToSignIn={() => router.replace(`/login?${query}`)}
        navigateToSignUp={() => router.replace(`/register?${query}`)}
      />
      <Link
        href={`/login?redirect_url=${encodeURIComponent(destination)}`}
        className={styles.guest}
      >
        Back to sign in
      </Link>
    </>
  );
}

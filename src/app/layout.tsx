import type { Metadata } from "next";
import "./globals.css";
import ClientProviders from "@/components/ClientProviders";
import { STORE_URL } from "@/lib/store";
export const metadata: Metadata = {
  title: {
    default: "MetaMart — Everyday essentials, considered.",
    template: "%s | MetaMart",
  },
  description:
    "Shop technology, fashion and home essentials in India. Prices in Indian rupees, secure card checkout and 30-day returns.",
  metadataBase: new URL(STORE_URL),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: STORE_URL,
    siteName: "MetaMart",
    title: "MetaMart — Everyday essentials, considered.",
    description: "Thoughtful finds for everyday living. Shop in Indian rupees.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "MetaMart",
    images: ["/opengraph-image"],
  },
  icons: { icon: "/favicon.svg", apple: "/logo.png" },
  manifest: "/site.webmanifest",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}

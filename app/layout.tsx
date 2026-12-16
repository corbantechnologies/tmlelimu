import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

import NextAuthProvider from "@/providers/NextAuthProvider";
import SessionTimeoutProvider from "@/providers/SessionTimeoutProvider";
import TanstackQueryProvider from "@/providers/TanstackQueryProvider";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "react-hot-toast";

// Same typeface as the Tamarind helpdesk, subset to Latin and served as woff2.
const googleSans = localFont({
  src: [{ path: "../public/fonts/GoogleSans-Variable-latin.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-google-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tamarind Elimu | SOPs and learning for Tamarind Group",
  description:
    "The official learning platform for Tamarind Group employees: standard operating procedures, progress tracking and badges.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${googleSans.variable} scroll-smooth antialiased`}>
      <body className="min-h-screen font-sans antialiased">
        <Toaster position="bottom-right" toastOptions={{ style: { fontSize: "14px" } }} />
        <NextAuthProvider>
          <SessionTimeoutProvider>
            <TanstackQueryProvider>
              <main className="relative">{children}</main>
            </TanstackQueryProvider>
          </SessionTimeoutProvider>
        </NextAuthProvider>
        <Analytics />
      </body>
    </html>
  );
}

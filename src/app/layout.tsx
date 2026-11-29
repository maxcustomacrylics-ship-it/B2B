import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// The root layout deliberately declares no `title` and no `description`.
//
// Two title templates used to live here ("%s | AcrylicPro Custom") and in
// `src/app/[locale]/layout.tsx` ("%s | Max Custom Acrylics"). Next.js only
// stashes a template when `i < metadataItems.length - 2`, so on `/en` — whose
// metadata stack is [root, locale, page] — the locale template was skipped
// and the root one won, producing "… | Max Custom Acrylics | AcrylicPro
// Custom". Removing the root template leaves exactly one template in play.
//
// The root description was also stale (old brand, "ISO certified", "15+ years
// of experience") and leaked onto any page without its own description. Every
// page now declares its own.

export const metadata: Metadata = {};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-DDRS7Z8PK1" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'G-DDRS7Z8PK1');`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}

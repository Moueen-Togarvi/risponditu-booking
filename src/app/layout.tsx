import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RispondiTu — Prenotazioni online per saloni e barbershop",
  description:
    "Piattaforma SaaS multi-tenant di prenotazioni per saloni di parrucchiere e barbershop. Landing page brandizzate dinamiche, flusso di booking asincrono e notifiche WhatsApp interattive.",
  keywords: [
    "RispondiTu",
    "prenotazioni salone",
    "barbershop",
    "multi-tenant SaaS",
    "booking",
    "WhatsApp",
    "Next.js",
  ],
  authors: [{ name: "RispondiTu" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "RispondiTu — Booking SaaS per saloni",
    description:
      "Prenotazioni online multi-tenant con landing brandizzate e WhatsApp interattivo.",
    siteName: "RispondiTu",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "RispondiTu — Booking SaaS",
    description: "Prenotazioni online multi-tenant con WhatsApp interattivo.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

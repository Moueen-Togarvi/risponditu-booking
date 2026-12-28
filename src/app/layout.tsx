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
  title: "RispondiTu — Online booking for salons and barbershops",
  description:
    "Online booking for hair salons and barbershops, with a branded page for each salon.",
  keywords: [
    "RispondiTu",
    "salon booking",
    "barbershop",
    "multi-tenant SaaS",
    "booking",
    "WhatsApp",
    "Next.js",
  ],
  authors: [{ name: "RispondiTu" }],
  icons: { icon: "/logo.svg" },
  openGraph: {
    title: "RispondiTu — Booking for salons",
    description:
      "Online booking with a branded page for each salon.",
    siteName: "RispondiTu",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "RispondiTu — Booking SaaS",
    description: "Online booking for salons and barbershops.",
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

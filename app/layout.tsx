
import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Geist,
  Geist_Mono,
  Manrope,
} from "next/font/google";

import "./globals.css";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const editorial = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const brandSans = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PATO",
    template: "%s | PATO",
  },
  description:
    "Discover everyday fashion with PATO. Explore styles for your everyday wardrobe.",
  applicationName: "PATO",
  openGraph: {
    type: "website",
    title: "PATO",
    description:
      "Discover everyday fashion with PATO. Explore styles for your everyday wardrobe.",
    siteName: "PATO",
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#041005",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`
        ${geistSans.variable}
        ${geistMono.variable}
        ${editorial.variable}
        ${brandSans.variable}
        h-full
      `}
    >
      <body className="min-h-dvh antialiased">
        {children}
        <Toaster
          position="top-right"
          closeButton
          duration={4500}
        />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Geist, JetBrains_Mono, Silkscreen } from "next/font/google";
import { BRAND } from "@/lib/brand";
import { Web3Provider } from "@/components/app/Web3Provider";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], display: "swap" });
const px = Silkscreen({ variable: "--font-px", subsets: ["latin"], display: "swap", weight: "400" });

const SITE = `https://${BRAND.domain}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: `${BRAND.name}: ${BRAND.tagline}`,
    template: `%s · ${BRAND.shortName}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    url: SITE,
    title: `${BRAND.name}: ${BRAND.tagline}`,
    description: BRAND.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name}: ${BRAND.tagline}`,
    description: BRAND.description,
  },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable} ${px.variable} h-full antialiased`}>
      <body className="min-h-full bg-bg text-ink">
        <Web3Provider>{children}</Web3Provider>
      </body>
    </html>
  );
}

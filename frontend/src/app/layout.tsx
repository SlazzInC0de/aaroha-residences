import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "AAROHA Residences · Twin towers by Varthur lake, Bengaluru",
  description:
    "Explore AAROHA Residences in 3D: pick a floor, open the plan of any home, take a 360° room tour and book a site visit.",
};

export const viewport: Viewport = {
  themeColor: "#14110f",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading the request headers renders the page per request, so each one gets its own CSP nonce.
  await headers();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

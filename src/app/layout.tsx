import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { wearScript } from "@/brand/dress";
import { DesignArrives } from "@/design/arrive";
import { Arrive } from "@/kit/Arrive";
import { fontVariables } from "./fonts";
import { LanguageRuntime } from "./language";
import { product } from "./product";
import { Shell } from "./Shell";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(product.url),
  title: `${product.title} | ${product.name}`,
  description: product.description,
  applicationName: product.name,
  alternates: { canonical: "/" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml", sizes: "any" }], apple: "/icons/apple.png" },
  openGraph: { title: product.title, description: product.description, url: product.url, siteName: product.name, type: "website", images: [{ url: "/social/en.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: product.title, description: product.description, images: ["/social/en.png"] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <DesignArrives here="new" />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant of this project, see brand/dress.ts
          dangerouslySetInnerHTML={{ __html: wearScript }}
        />
      </head>
      <body>
        <Arrive />
        <Shell>{children}</Shell>
        <LanguageRuntime />
      </body>
    </html>
  );
}

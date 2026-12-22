import type { Metadata } from "next";
import { Home } from "@/home/Home";
import { product } from "./product";

export const metadata: Metadata = {
  title: { absolute: `${product.title} | ${product.name}` },
  description: product.description,
  alternates: { canonical: "/" },
};

const facts = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: product.name,
  url: product.url,
  description: product.description,
  applicationCategory: "DesignApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: constants of this project
        dangerouslySetInnerHTML={{ __html: JSON.stringify(facts).replaceAll("<", "\\u003c") }}
      />
      <Home />
    </>
  );
}

export const product = {
  name: "BrandOS",
  id: "brandos",
  url: "https://brandos.deadlymind.com",
  title: "Turn your logo into a brand guide",
  description: "Drop a logo and get a brand guide with clear space, colours, contrast, type and voice, and a kit with every file you need. Free, and nothing is uploaded.",
  source: "https://github.com/Deadlymind/brandos",
  color: "#d8101f",
} as const;

/** Title and description of a page, for search results and shared links. */
export function pageMetadata(path: string, title: string, description: string) {
  const full = `${title} | ${product.name}`;
  const images = [{ url: "/social/en.png", width: 1200, height: 630 }];
  return {
    title: { absolute: full },
    description,
    alternates: { canonical: path },
    openGraph: { title: full, description, url: path, siteName: product.name, type: "website" as const, images },
    twitter: { card: "summary_large_image" as const, title: full, description, images: ["/social/en.png"] },
  };
}

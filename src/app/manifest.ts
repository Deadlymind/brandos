import type { MetadataRoute } from "next";
import { appManifest } from "@/kit/manifest";
import { product } from "./product";

export const dynamic = "force-static";
export default (): MetadataRoute.Manifest => appManifest("brandos", { description: product.description, themeColor: product.color, backgroundColor: "#ffffff" });

// Every typeface the site offers for a brand. Only the first belongs to every
// page; the others arrive when something is set in them.
import { Bitter, Bodoni_Moda, DM_Sans, JetBrains_Mono, Nunito, Oswald, Schibsted_Grotesk, Space_Grotesk } from "next/font/google";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], display: "swap", variable: "--f-schibsted" });
const bodoni = Bodoni_Moda({ subsets: ["latin"], display: "swap", variable: "--f-bodoni", axes: ["opsz"], preload: false });
const bitter = Bitter({ subsets: ["latin"], display: "swap", variable: "--f-bitter", preload: false });
const oswald = Oswald({ subsets: ["latin"], display: "swap", variable: "--f-oswald", preload: false });
const nunito = Nunito({ subsets: ["latin"], display: "swap", variable: "--f-nunito", preload: false });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--f-jetbrains", preload: false });
const dm = DM_Sans({ subsets: ["latin"], display: "swap", variable: "--f-dm", preload: false });
const space = Space_Grotesk({ subsets: ["latin"], display: "swap", variable: "--f-space", preload: false });

export const fontVariables = [schibsted, bodoni, bitter, oswald, nunito, jetbrains, dm, space].map((font) => font.variable).join(" ");

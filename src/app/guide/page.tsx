import { Headline } from "../Headline";
import { pageMetadata } from "../product";
import { Steps } from "./Steps";
import "../text.css";

export const metadata = pageMetadata("/guide/", "How it works", "From a logo to a brand guide: open the file, check the colours, choose typefaces, write how the brand sounds and take the kit with you.");
export default function Page() {
  return (
    <article className="text-page">
      <Headline>How it works</Headline>
      <Steps />
    </article>
  );
}

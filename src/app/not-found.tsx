import Link from "next/link";
import { Headline } from "./Headline";
import "./text.css";

export const metadata = { title: { absolute: "Page not found | BrandOS" }, robots: { index: false } };
export default function NotFound() {
  return (
    <section className="text-page lost">
      <Headline>Page not found</Headline>
      <div>
        <p>This address is not part of the guide. The pages that are can be found from here.</p>
        <div className="text-buttons">
          <Link href="/" className="button">
            Home
          </Link>
          <Link href="/editor/" className="button quiet">
            Open editor
          </Link>
        </div>
      </div>
    </section>
  );
}

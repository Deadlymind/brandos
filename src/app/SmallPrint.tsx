// The promise and the last links. At the foot of every page, and in the
// workspace at the end of the contents, because that page does not scroll.
import Link from "next/link";
import { product } from "./product";

export function SmallPrint() {
  return (
    <footer className="small-print">
      <p>Files stay on your device</p>
      <nav>
        <Link href="/privacy/">Privacy</Link>
        <Link href="/faq/">FAQ</Link>
        <a href={product.source} target="_blank" rel="noreferrer">
          View source
        </a>
        <a href="https://deadlymind.com/en/loadout" target="_blank" rel="noreferrer" translate="no">
          Loadout
        </a>
      </nav>
    </footer>
  );
}

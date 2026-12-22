"use client";
// The frame around every page: a band in the brand's colour above, a few
// lines of small print below, and the parts that all Loadout apps share.
import { Menu, Moon, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeProvider, useTheme } from "next-themes";
import { type ReactNode, useEffect, useRef } from "react";
import { BrandProvider } from "@/brand/state";
import { t } from "@/i18n";
import { Kit, LoadoutButton } from "@/kit";
import { useLocale } from "@/use-locale";
import { AppMark } from "./AppMark";
import { LanguageMenu } from "./language";
import { product } from "./product";

const pages = [
  { href: "/editor/", title: "Editor" },
  { href: "/guide/", title: "How it works" },
  { href: "/faq/", title: "FAQ" },
  { href: "/privacy/", title: "Privacy" },
] as const;

function Header() {
  useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const drawer = useRef<HTMLDialogElement>(null);
  const here = `${usePathname().replace(/\/$/, "")}/`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page closes the menu
  useEffect(() => drawer.current?.close(), [here]);
  const links = pages.map(({ href, title }) => (
    <Link key={href} href={href} aria-current={href === here ? "page" : undefined}>
      {title}
    </Link>
  ));
  return (
    <header className="band">
      <Link href="/" className="band-name" translate="no">
        <AppMark />
        {product.name}
      </Link>
      <nav className="band-pages" aria-label={t("Main")}>
        {links}
      </nav>
      <div className="band-tools">
        <LanguageMenu />
        <button type="button" className="band-button" aria-label={t("Toggle theme")} title={t("Toggle theme")} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          <Sun className="when-dark" size={19} aria-hidden="true" />
          <Moon className="when-light" size={19} aria-hidden="true" />
        </button>
        <button type="button" className="band-button band-menu" aria-label={t("Menu")} aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
          <Menu size={21} aria-hidden="true" />
        </button>
        <LoadoutButton />
      </div>
      <dialog ref={drawer} className="drawer" aria-label={t("Menu")} onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
        <button type="button" className="band-button" aria-label={t("Close")} onClick={() => drawer.current?.close()}>
          <X size={21} aria-hidden="true" />
        </button>
        <nav aria-label={t("Menu")}>
          <Link href="/" aria-current={here === "/" ? "page" : undefined}>
            Home
          </Link>
          {links}
        </nav>
      </dialog>
    </header>
  );
}

function Footer() {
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

export function Shell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
      <BrandProvider>
        <a href="#content" className="skip">
          Skip to content
        </a>
        <Header />
        <main id="content" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </BrandProvider>
      <Kit app="brandos" pages={[{ href: "/", title: "Home" }, ...pages]} />
    </ThemeProvider>
  );
}

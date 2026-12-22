"use client";
// The frame around every page: a band in the brand's colour above, a few
// lines of small print below, and the parts that all Loadout apps share.
import { Menu, Moon, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeProvider, useTheme } from "next-themes";
import { type ReactNode, useEffect, useRef } from "react";
import { BrandProvider, useBrand } from "@/brand/state";
import { Tab } from "@/brand/Tab";
import { t } from "@/i18n";
import { Kit, LoadoutButton } from "@/kit";
import { setCurrentApp } from "@/kit/save";
import { useLocale } from "@/use-locale";
import { AppMark } from "./AppMark";
import { headSize } from "./Headline";
import { LanguageMenu } from "./language";
import { product } from "./product";
import { SmallPrint } from "./SmallPrint";

// Known before anything is drawn: the list behind "Send to" leaves this app out,
// and has to be the same on the server and in the browser.
setCurrentApp(product.id);

const pages = [
  { href: "/editor/", title: "Editor" },
  { href: "/guide/", title: "How it works" },
  { href: "/faq/", title: "FAQ" },
  { href: "/privacy/", title: "Privacy" },
] as const;

function Header() {
  useLocale();
  const { brand } = useBrand();
  const { resolvedTheme, setTheme } = useTheme();
  const drawer = useRef<HTMLDialogElement>(null);
  const here = `${usePathname().replace(/\/$/, "")}/`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page closes the menu
  useEffect(() => drawer.current?.close(), [here]);
  // In the drawer of a phone the names are as large as headings.
  const links = pages.map(({ href, title }) => (
    <Link key={href} href={href} aria-current={href === here ? "page" : undefined} style={headSize(t(title), brand, 640)}>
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

export function Shell({ children }: { children: ReactNode }) {
  const workspace = usePathname().startsWith("/editor");
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
      <BrandProvider>
        <Tab />
        <a href="#content" className="skip">
          Skip to content
        </a>
        <Header />
        <main id="content" tabIndex={-1}>
          {children}
        </main>
        {workspace ? null : <SmallPrint />}
      </BrandProvider>
      <Kit app={product.id} pages={[{ href: "/", title: "Home" }, ...pages]} />
    </ThemeProvider>
  );
}

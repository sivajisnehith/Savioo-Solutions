import { ArrowUp } from "lucide-react";
import type { ReactNode } from "react";
import { site } from "../config/site.ts";
function Logo() {
  return (
    <a className="brand" href="#top">
      <img src="/mark.svg" width="38" height="38" alt="" />
      {site.logo}
    </a>
  );
}
export function Layout({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="wrap flex items-center justify-between" id="top">
        <Logo />
        <nav className="flex items-center" aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#pilot">Pilot fit</a>
          <a href="#faq">FAQ</a>
          <a href={site.ownerLoginPath}>Log in</a>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="wrap flex items-center justify-between">
        <Logo />
        <a href="#top">
          Back to top <ArrowUp size={16} />
        </a>
      </footer>
    </>
  );
}

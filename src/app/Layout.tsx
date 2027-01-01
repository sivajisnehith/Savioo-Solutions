import type { ReactNode } from "react";
import { Footer } from "../features/landing/components/Footer.tsx";
import { PilotForm } from "../features/landing/components/PilotForm.tsx";
import { Navigation } from "../features/landing/components/Navigation.tsx";
export function Layout({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navigation />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
      <PilotForm />
    </>
  );
}

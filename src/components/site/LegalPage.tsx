import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="site-surface min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl break-words px-5 pb-20 pt-12">
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">{title}</h1>
        <p className="mt-2 text-xs text-muted-foreground">Última atualização: {updated}</p>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

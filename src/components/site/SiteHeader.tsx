import { Link, useLocation } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/session-context";
import { Logo } from "./Logo";

export function SiteHeader() {
  const { session } = useSession();
  const back = useLocation({ select: (l) => (l.pathname === "/planos" ? "/planos" : undefined) });
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link to="/" aria-label="Contiva, início">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
          <a href="/#recursos" className="hover:text-foreground">Recursos</a>
          <a href="/#casal" className="hover:text-foreground">Para casais</a>
          <Link to="/planos" className="hover:text-foreground">Planos</Link>
          <a href="/#duvidas" className="hover:text-foreground">Dúvidas</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild className="md:hidden">
            <Link to="/planos">Planos</Link>
          </Button>
          {session ? (
            <>
            <Button variant="outline" asChild><Link to="/empresas">Hospedagem</Link></Button>
            <Button asChild>
              <Link to="/app">Abrir meu painel</Link>
            </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild className="hidden sm:inline-flex">
                <Link to="/auth" search={back ? { redirect: back } : {}}>Entrar</Link>
              </Button>
              <Button asChild>
                <Link to="/auth" search={{ modo: "cadastro", ...(back ? { redirect: back } : {}) }}>Testar grátis</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

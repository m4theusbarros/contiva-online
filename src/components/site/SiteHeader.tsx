import { Link, useLocation } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/session-context";
import { Logo } from "./Logo";

export function SiteHeader() {
  const { session } = useSession();
  const back = useLocation({ select: (l) => (["/planos", "/planos-restaurante", "/planos-hospedagem"].includes(l.pathname) ? l.pathname : undefined) });
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
        <Link to="/" aria-label="Contiva, início">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
          <Link to="/planos-restaurante" className="hover:text-foreground">Restaurante</Link>
          <Link to="/planos-hospedagem" className="hover:text-foreground">Hospedagem</Link>
          <Link to="/app" className="hover:text-foreground">Finanças</Link>
          <Link to="/planos" className="hover:text-foreground">Planos</Link>
          <a href="/#duvidas" className="hover:text-foreground">Dúvidas</a>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild className="md:hidden">
            <Link to="/planos">Planos</Link>
          </Button>
          {session ? (
            <>
            <Button asChild>
              <Link to="/conta">Minha conta</Link>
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

import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/session-context";
import { Logo } from "./Logo";

export function SiteHeader() {
  const { session } = useSession();
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
        <Link to="/" aria-label="Contiva, início">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
          <Link to="/restaurante" className="hover:text-foreground">Restaurante</Link>
          <Link to="/hospedagem" className="hover:text-foreground">Hospedagem</Link>
          <Link to="/financas" className="hover:text-foreground">Finanças</Link>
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
              <Button variant="outline" asChild>
                <Link to="/auth" search={{ modo: "entrar" }}>Entrar</Link>
              </Button>
              <Button asChild>
                <Link to="/auth" search={{ modo: "cadastro" }}>Testar grátis</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

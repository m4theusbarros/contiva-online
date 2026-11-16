import { Link } from "@tanstack/react-router";
import { LogoLight } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="bg-deep text-deep-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <LogoLight />
          <p className="mt-4 max-w-xs text-sm text-deep-foreground/70">
            Restaurante, Hospedagem e Finanças — a Contiva para sua empresa ou sua casa.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Produto</p>
          <ul className="mt-3 space-y-2 text-deep-foreground/70">
            <li><Link to="/financas" className="hover:text-deep-foreground">Finanças</Link></li>
            <li><Link to="/restaurante" className="hover:text-deep-foreground">Restaurante</Link></li>
            <li><Link to="/hospedagem" className="hover:text-deep-foreground">Hospedagem</Link></li>
            <li><Link to="/planos" className="hover:text-deep-foreground">Planos</Link></li>
            <li><Link to="/planos-restaurante" className="hover:text-deep-foreground">Plano Restaurante</Link></li>
            <li><Link to="/planos-hospedagem" className="hover:text-deep-foreground">Plano Hospedagem</Link></li>
            <li><a href="/#duvidas" className="hover:text-deep-foreground">Dúvidas</a></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Conta</p>
          <ul className="mt-3 space-y-2 text-deep-foreground/70">
            <li><Link to="/auth" className="hover:text-deep-foreground">Entrar</Link></li>
            <li><Link to="/auth" search={{ modo: "cadastro" }} className="hover:text-deep-foreground">Criar conta</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Legal</p>
          <ul className="mt-3 space-y-2 text-deep-foreground/70">
            <li><Link to="/termos" className="hover:text-deep-foreground">Termos de Uso</Link></li>
            <li><Link to="/reembolso" className="hover:text-deep-foreground">Reembolso</Link></li>
            <li><Link to="/privacidade" className="hover:text-deep-foreground">Privacidade</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-deep-foreground/10">
        <p className="mx-auto max-w-6xl px-5 py-6 text-xs text-deep-foreground/50">
          © {new Date().getFullYear()} Contiva · Matheus Barros. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}

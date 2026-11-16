import { Link } from "@tanstack/react-router";
export function LegalLinks() {
 return <p className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground"><Link to="/termos" className="underline underline-offset-4">Termos de Uso</Link><Link to="/privacidade" className="underline underline-offset-4">Política de Privacidade</Link><Link to="/reembolso" className="underline underline-offset-4">Política de Reembolso</Link></p>;
}

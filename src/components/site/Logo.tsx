import logo from "@/assets/contiva-logo.png.asset.json";
import mark from "@/assets/contiva-mark.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return <img src={logo.url} alt="Contiva" className={cn("h-7 w-auto", className)} />;
}

/** Mark + typeset name, for dark backgrounds. */
export function LogoLight({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <img src={mark.url} alt="" className="h-7 w-7 object-contain" />
      <span className="font-display text-2xl font-bold tracking-tight text-deep-foreground">
        contiva<span className="text-leaf">.</span>
      </span>
    </span>
  );
}

export function Mark({ className }: { className?: string }) {
  return <img src={mark.url} alt="" className={cn("h-8 w-8 object-contain", className)} />;
}

import { getPaddleEnvironment } from "@/lib/paddle";

export function PaymentTestModeBanner() {
  if (getPaddleEnvironment() !== "sandbox") return null;
  return (
    <div className="w-full border-b border-border bg-secondary px-4 py-2 text-center text-xs text-secondary-foreground">
      Pagamentos da prévia estão em modo de teste — nenhum valor real é cobrado. Use o cartão 4242 4242 4242 4242.
    </div>
  );
}

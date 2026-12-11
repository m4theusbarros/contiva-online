import { useEffect, useState } from "react";
import { trialDaysLeft } from "@/lib/plans";

/** Refresh locally, including at the exact deadline; no database polling. */
export function useTrialDays(endsAt: string | null | undefined) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      const current = new Date();
      setNow(current);
      const remaining = endsAt ? new Date(endsAt).getTime() - current.getTime() : 0;
      if (remaining > 0) timer = setTimeout(update, Math.min(60_000, remaining));
    };
    update();
    return () => { if (timer) clearTimeout(timer); };
  }, [endsAt]);
  return endsAt && now ? trialDaysLeft(endsAt, now) : null;
}
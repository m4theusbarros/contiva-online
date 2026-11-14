import { createContext, useContext } from "react";
import type { Session } from "@supabase/supabase-js";

export interface SessionState {
  session: Session | null;
  ready: boolean;
}

export const SessionContext = createContext<SessionState>({ session: null, ready: false });

export const useSession = () => useContext(SessionContext);

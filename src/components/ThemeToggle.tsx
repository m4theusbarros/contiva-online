import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const apply = () => { let theme = ""; try { theme = localStorage.getItem("contiva-theme") ?? ""; } catch { /* storage unavailable */ }
      const value = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.classList.toggle("dark", value); setDark(value);
      document.querySelectorAll("iframe").forEach(frame => frame.contentWindow?.postMessage({ __ctv: 1, t: "theme", value: value ? "dark" : "light" }, location.origin));
    };
    apply(); window.addEventListener("storage", apply); window.addEventListener("contiva-theme", apply);
    return () => { window.removeEventListener("storage", apply); window.removeEventListener("contiva-theme", apply); };
  }, []);
  return <Button variant="outline" size="icon" title={dark ? "Tema claro" : "Tema escuro"} aria-label={dark ? "Tema claro" : "Tema escuro"} onClick={() => { try { localStorage.setItem("contiva-theme", dark ? "light" : "dark"); } catch { /* storage unavailable */ } window.dispatchEvent(new Event("contiva-theme")); }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</Button>;
}
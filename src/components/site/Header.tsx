import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, Moon, Search, ShoppingBag, SunMedium, User } from "lucide-react";
import { Logo } from "./brand";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { fetchCategories } from "@/lib/catalog";
import { useQuery } from "@tanstack/react-query";

export function Header() {
  const { count } = useCart();
  const { isStaff } = useAuth();
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const [isDark, setIsDark] = useState(false);
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const roots = categories.filter((c) => !c.parent_id && c.is_active);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("pmd-theme", next ? "dark" : "light");
    } catch {
      // stockage indisponible (navigation privée, etc.) — pas bloquant
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ to: "/recherche", search: { q: term } });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-3 px-4">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-6">
            <div className="mb-8">
              <Logo />
            </div>
            <nav className="flex flex-col gap-1">
              {roots.map((c) => (
                <Link
                  key={c.id}
                  to="/categorie/$slug"
                  params={{ slug: c.slug }}
                  className="rounded-md px-3 py-2.5 text-lg font-semibold hover:bg-secondary"
                >
                  {c.name}
                </Link>
              ))}
              <Link to="/suivi" className="rounded-md px-3 py-2.5 text-lg font-semibold hover:bg-secondary">
                Suivre ma commande
              </Link>
              {isStaff && (
                <Link to="/admin" className="rounded-md px-3 py-2.5 text-lg font-semibold hover:bg-secondary">
                  Back-office
                </Link>
              )}
            </nav>
          </SheetContent>
        </Sheet>

        <Logo />

        <nav className="ml-8 hidden items-center gap-6 lg:flex">
          {roots.map((c) => (
            <Link
              key={c.id}
              to="/categorie/$slug"
              params={{ slug: c.slug }}
              className="relative py-1 text-[13px] font-medium tracking-wide text-foreground/70 transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              {c.name}
            </Link>
          ))}
        </nav>

        <form onSubmit={submit} className="ml-auto hidden max-w-xs flex-1 items-center md:flex">
          <div className="flex w-full items-center gap-2 border-b border-border px-1 py-1.5 transition-colors focus-within:border-ember">
            <Search className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Rechercher…"
              aria-label="Rechercher"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
            onClick={toggleTheme}
          >
            {isDark ? <SunMedium /> : <Moon />}
          </Button>
          <Button asChild variant="ghost" size="icon" aria-label="Suivre ma commande">
            <Link to="/suivi">
              <User />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="relative" aria-label="Panier">
            <Link to="/panier">
              <ShoppingBag />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-ember text-[11px] font-bold text-ember-foreground">
                  {count}
                </span>
              )}
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
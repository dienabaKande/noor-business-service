import { Link } from "@tanstack/react-router";
import { Logo } from "./brand";
import { useQuery } from "@tanstack/react-query";
import { fetchCategories } from "@/lib/catalog";
import { Instagram, Facebook, Youtube, MessageCircle } from "lucide-react";

const socials = [
  { label: "Instagram", href: "https://instagram.com", Icon: Instagram },
  { label: "Facebook", href: "https://facebook.com", Icon: Facebook },
  { label: "YouTube", href: "https://youtube.com", Icon: Youtube },
  { label: "WhatsApp", href: "https://wa.me/221770000000", Icon: MessageCircle },
];

export function Footer() {
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });

  return (
    <footer className="ink-panel grain mt-24">
      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo onLight={false} />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-foreground/70">
              Maraîcher sénégalais. Récolté le matin, livré le jour même.
            </p>
            <div className="mt-6 flex gap-2">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="group grid size-10 place-items-center rounded-full border border-ink-foreground/15 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink-foreground/40 hover:bg-ink-foreground hover:text-ink"
                >
                  <Icon className="size-4" strokeWidth={1.5} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[10px] uppercase tracking-[0.24em] text-ink-foreground/45">Rayons</h3>
            <ul className="mt-5 space-y-2.5 text-sm text-ink-foreground/80">
              {categories
                .filter((c) => !c.parent_id)
                .map((c) => (
                  <li key={c.id}>
                    <Link to="/categorie/$slug" params={{ slug: c.slug }} className="transition-colors hover:text-ink-foreground">
                      {c.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] uppercase tracking-[0.24em] text-ink-foreground/45">Contact</h3>
            <ul className="mt-5 space-y-2.5 text-sm text-ink-foreground/80">
              <li>
                <a href="https://wa.me/221770000000" className="transition-colors hover:text-ink-foreground">
                  +221 77 000 00 00
                </a>
              </li>
              <li>
                <Link to="/legal" className="transition-colors hover:text-ink-foreground">
                  Mentions légales & CGV
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-ink-foreground/10 py-5 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-ink-foreground/50">
        © {new Date().getFullYear()} PMD — Dakar, Sénégal
      </div>
    </footer>
  );
}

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
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-panel-foreground/75">
              Tout ce qu'il vous faut, livré à Dakar et dans les régions du Sénégal.
            </p>
            <div className="mt-6 flex gap-2">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="group grid size-10 place-items-center rounded-full border border-panel-foreground/20 text-panel-foreground/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-panel-foreground/50 hover:bg-panel-foreground hover:text-panel"
                >
                  <Icon className="size-4" strokeWidth={1.5} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[10px] uppercase tracking-[0.24em] text-panel-foreground/50">
              Rayons
            </h3>
            <ul className="mt-5 space-y-2.5 text-sm text-panel-foreground/85">
              {categories
                .filter((c) => !c.parent_id)
                .map((c) => (
                  <li key={c.id}>
                    <Link
                      to="/categorie/$slug"
                      params={{ slug: c.slug }}
                      className="transition-colors hover:text-panel-foreground"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] uppercase tracking-[0.24em] text-panel-foreground/50">
              Contact
            </h3>
            <ul className="mt-5 space-y-2.5 text-sm text-panel-foreground/85">
              <li>
                <a
                  href="https://wa.me/221770000000"
                  className="transition-colors hover:text-panel-foreground"
                >
                  +221 77 161 39 07
                </a>
              </li>
              <li>
                <Link to="/legal" className="transition-colors hover:text-panel-foreground">
                  Mentions légales & CGV
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-panel-foreground/15 py-5 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-panel-foreground/60">
        © {new Date().getFullYear()} NOOR BUSINESS SERVICE — Dakar, Sénégal
      </div>
    </footer>
  );
}
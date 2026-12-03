import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { fetchCategories, fetchProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/site/ProductCard";
import { CategoryIcon } from "@/components/site/brand";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NOOR BUSINESS SERVICE, tout ce qu'il vous faut, livré à Dakar" },
      {
        name: "description",
        content:
          "Mode, high-tech, maison, beauté, alimentaire et bien plus, livrés partout à Dakar et au Sénégal. Paiement Wave, Orange Money ou à la livraison.",
      },
      { property: "og:title", content: "NOOR BUSINESS SERVICE" },
      {
        property: "og:description",
        content: "Tout ce qu'il vous faut, dans une seule commande, livré à Dakar.",
      },
    ],
  }),
  component: Home,
});

/** Slides du carrousel héro */
const HERO_SLIDES = [
  { src: "/images/hero/hero-1.jpeg", alt: "Livraison de commandes à Dakar" },
  { src: "/images/hero/hero-2.jpg", alt: "Colis NOOR BUSINESS SERVICE prêt à être livré" },
  { src: "/images/hero/hero-3.jpeg", alt: "Commandez en quelques clics, payez en toute sécurité et recevez vos articles rapidement chez vous" },
  { src: "/images/hero/hero-4.jpeg", alt: "Commandez en quelques clics, payez en toute sécurité et recevez vos articles rapidement chez vous" },

];

function Home() {
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: featured = [] } = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => fetchProducts({ featured: true, limit: 6 }),
  });
  const { data: latest = [] } = useQuery({
    queryKey: ["products", "latest"],
    queryFn: () => fetchProducts({ limit: 9 }),
  });

  // Carrousel héro
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSlide((s) => (s + 1) % HERO_SLIDES.length), 6000);
    return () => clearInterval(id);
  }, []);

  const roots = categories.filter((c) => !c.parent_id && c.is_active);
  const grid = featured.length > 0 ? featured : latest;

  return (
    <div className="space-y-24 pb-12">
      {/* ===================================================== */}
      {/* HERO — pleine largeur écran (hors du max-w-6xl)       */}
      {/* ===================================================== */}
      <section className="relative isolate flex min-h-[85vh] w-full items-center overflow-hidden border-b border-border">
        {/* Images en arrière-plan (crossfade + Ken Burns) */}
        <div aria-hidden className="absolute inset-0 -z-10">
          {HERO_SLIDES.map((s, i) => (
            <img
              key={s.src}
              src={s.src}
              alt=""
              loading={i === 0 ? "eager" : "lazy"}
              className={`absolute inset-0 size-full object-cover transition-opacity duration-[1400ms] ease-out ${
                i === slide ? "opacity-100" : "opacity-0"
              }`}
              style={{
                animation: i === slide ? "kenburns 8s ease-out both" : undefined,
              }}
            />
          ))}
        </div>

        {/* Voile dégradé — lisibilité en clair ET en sombre */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-b from-background/60 via-background/45 to-background/90 dark:from-background/75 dark:via-background/60 dark:to-background/95"
        />

        {/* Contenu centré — ici on remet un conteneur max-w pour la lisibilité */}
        <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center space-y-10 px-6 py-24 text-center sm:px-12 sm:py-32">
          <div className="rise inline-flex items-center gap-2 border border-border bg-card/70 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-foreground/80 backdrop-blur-md">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-ember opacity-75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-ember" />
            </span>
            Livraison en 24h à Dakar
          </div>

          <h1 className="display text-[clamp(3rem,9vw,6.5rem)] leading-[0.9] tracking-tight text-ink drop-shadow-sm dark:text-foreground">
            Tout ce qu'il vous faut,
            <br />
            <em className="relative inline-block italic text-ember">
              livré à Dakar
              <span
                aria-hidden
                className="absolute -bottom-2 left-0 h-px w-full origin-left scale-x-0 bg-ember"
                style={{ animation: "growLine 1.2s 0.4s ease-out forwards" }}
              />
            </em>
          </h1>

          <p className="mx-auto max-w-xl text-lg leading-relaxed text-foreground/90 sm:text-xl">
            Mode, high-tech, maison, beauté, alimentaire et bien plus, réunis dans une seule
            commande.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/recherche"
              search={{ q: "" }}
              className="group relative overflow-hidden bg-ember px-8 py-4 font-medium text-ember-foreground transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-12px] hover:shadow-ember/60"
            >
              <span className="relative z-10 flex items-center gap-2">
                Explorer le catalogue
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </span>
              <span
                aria-hidden
                className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
              />
            </Link>

            <Link
              to="/suivi"
              className="group relative border border-ember bg-background/60 px-8 py-4 font-medium text-ember backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-sand"
            >
              <span className="relative z-10 flex items-center gap-2">
                Suivre ma commande
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </span>
            </Link>
          </div>

          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 pt-4 text-xs uppercase tracking-[0.2em] text-foreground/70 dark:text-foreground/80">
            <span>+2 000 produits</span>
            <span className="hidden sm:inline">•</span>
            <span>Paiement sécurisé</span>
            <span className="hidden sm:inline">•</span>
            <span>Retour 7 jours</span>
          </div>
        </div>

        {/* Indicateurs de slide */}
        <div className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Voir l'image ${i + 1}`}
              onClick={() => setSlide(i)}
              className={`h-1.5 transition-all duration-500 ${
                i === slide
                  ? "w-8 bg-ember"
                  : "w-1.5 bg-foreground/40 hover:bg-foreground/70"
              }`}
            />
          ))}
        </div>
      </section>

      {/* ===================================================== */}
      {/* CONTENU — remis dans un conteneur centré              */}
      {/* ===================================================== */}
      <div className="mx-auto max-w-6xl space-y-24 px-6 sm:px-12">
        {/* ============================================ */}
{/* MARQUEE — transition hero → catégories       */}
{/* ============================================ */}
<section className="relative overflow-hidden border-y border-border py-6">
  {/* Dégradés sur les bords pour fondre le texte */}
  <div
    aria-hidden
    className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-background to-transparent"
  />
  <div
    aria-hidden
    className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-background to-transparent"
  />

  <div className="marquee-track">
    {[...Array(2)].map((_, dup) => (
      <div key={dup} className="flex shrink-0 items-center gap-8 pr-8">
        {[
          "Livraison 24h",
          "Wave",
          "Orange Money",
          "Free Money",
          "Cash à la livraison",
          "Frais garantis",
          "+2 000 produits",
          "Retour 7 jours",
          "Dakar & régions",
        ].map((word, i) => (
          <span
            key={`${dup}-${i}`}
            className="flex items-center gap-8 text-xs uppercase tracking-[0.3em] text-foreground/60 dark:text-foreground/70"
          >
            <span>{word}</span>
            <span className="size-1 rounded-full bg-ember" />
          </span>
        ))}
      </div>
    ))}
  </div>
</section>
        {/* CATEGORIES */}
        <nav className="relative flex flex-wrap justify-center gap-x-8 gap-y-4 border-y border-border py-8">
          {roots.map((c, i) => (
            <Link
              key={c.id}
              to="/categorie/$slug"
              params={{ slug: c.slug }}
              className="group relative flex items-center gap-2 display text-2xl text-ink transition-all duration-300 hover:-translate-y-0.5 hover:opacity-100 dark:text-foreground"
              activeProps={{ className: "opacity-100" }}
              style={{ animation: `fadeUp 0.6s ${i * 0.06}s ease-out both` }}
            >
              <CategoryIcon
                name={c.icon}
                className="size-5 opacity-70 transition-all duration-300 group-hover:scale-110 group-hover:text-ember group-hover:opacity-100"
                strokeWidth={1.5}
              />
              <span className="relative">
                {c.name}
                <span
                  aria-hidden
                  className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-ember transition-transform duration-300 group-hover:scale-x-100"
                />
              </span>
            </Link>
          ))}
        </nav>

        {/* SELECTION */}
        <section className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          {grid.map((p, i) => (
            <div
              key={p.id}
              className="transition-transform duration-500 hover:-translate-y-1"
              style={{ animation: `fadeUp 0.7s ${i * 0.08}s ease-out both` }}
            >
              <ProductCard product={p} index={i} />
            </div>
          ))}
        </section>

        {latest.length > 0 && featured.length > 0 && (
          <section className="space-y-10">
            <div className="flex items-end justify-between border-b border-border pb-4">
              <h2 className="display text-4xl text-ink dark:text-foreground">
                Toutes les nouveautés
                <span className="ml-3 inline-block size-2 animate-pulse rounded-full bg-ember align-middle" />
              </h2>
              <Link
                to="/recherche"
                search={{ q: "" }}
                className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-ember transition-colors hover:text-ink dark:hover:text-foreground"
              >
                Voir tout
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {latest.map((p, i) => (
                <div
                  key={p.id}
                  className="transition-transform duration-500 hover:-translate-y-1"
                  style={{ animation: `fadeUp 0.7s ${i * 0.06}s ease-out both` }}
                >
                  <ProductCard product={p} index={i} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CONFIANCE */}
        <div className="relative flex flex-col items-center gap-6 border-t border-border pt-12 text-foreground/70 dark:text-foreground/80">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-px left-1/2 h-px w-32 -translate-x-1/2 bg-gradient-to-r from-transparent via-ember to-transparent"
          />
          <p className="text-[10px] uppercase tracking-[0.2em]">
            Livraison à Dakar et dans les régions • Paiement sécurisé
          </p>
          <div className="flex flex-wrap justify-center gap-8 text-[10px] font-semibold uppercase tracking-tight">
            {["Wave", "Orange Money", "Free Money", "Cash à la livraison"].map((label, i) => (
              <span
                key={label}
                className="cursor-default transition-all duration-300 hover:-translate-y-0.5 hover:text-ember"
                style={{ animation: `fadeUp 0.6s ${i * 0.08}s ease-out both` }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Keyframes locales */}
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes growLine {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @keyframes kenburns {
          from { transform: scale(1); }
          to { transform: scale(1.08); }
        }
      `}</style>
    </div>
  );
}
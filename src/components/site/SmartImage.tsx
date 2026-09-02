import { useState } from "react";

type Props = {
  src?: string | null;
  alt: string;
  className?: string;
  /** Ratio CSS du conteneur, ex "4 / 5" */
  ratio?: string;
  /** true pour l'image LCP (hero, 1re carte) */
  priority?: boolean;
  sizes?: string;
  width?: number;
  height?: number;
};

/**
 * Image optimisée mobile :
 * - chargement paresseux + décodage asynchrone (hors image prioritaire)
 * - conteneur à ratio fixe → aucun décalage de mise en page (CLS)
 * - apparition progressive avec fond « shimmer » pendant le téléchargement
 * - variantes WebP/AVIF servies automatiquement quand l'hébergeur le propose
 */
export function SmartImage({
  src,
  alt,
  className = "",
  ratio = "4 / 5",
  priority = false,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px",
  width,
  height,
}: Props) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-sand ${loaded ? "" : "shimmer"}`}
      style={{ aspectRatio: ratio }}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          {...(width ? { width } : {})}
          {...(height ? { height } : {})}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          decoding={priority ? "sync" : "async"}
          fetchPriority={priority ? "high" : "auto"}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`size-full object-cover transition-[opacity,transform,filter] duration-700 ease-out ${
            loaded ? "scale-100 opacity-100 blur-0" : "scale-[1.03] opacity-0 blur-md"
          } ${className}`}
        />
      ) : (
        <div className="size-full bg-sand" aria-hidden />
      )}
    </div>
  );
}

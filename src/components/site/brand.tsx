import { Link } from "@tanstack/react-router";
import lockup from "@/assets/pmd-lockup.png.asset.json";
import {
  Apple,
  Footprints,
  Headphones,
  Package,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  shirt: Shirt,
  smartphone: Smartphone,
  sofa: Sofa,
  sparkles: Sparkles,
  apple: Apple,
  headphones: Headphones,
  footprints: Footprints,
  package: Package,
};

export function CategoryIcon({
  name,
  className,
  strokeWidth,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = ICONS[name] ?? Package;
  return <Icon className={className} strokeWidth={strokeWidth} />;
}


export function Logo({
  compact = false,
  onLight = true,
}: {
  compact?: boolean;
  onLight?: boolean;
}) {
  return (
    <Link
      to="/"
      className={
        onLight
          ? "inline-flex items-center"
          : "inline-flex items-center rounded-2xl bg-[#f7f7f7] px-3 py-2"
      }
      aria-label="PMD — def bamou"
    >
      <img
        src={lockup.url}
        alt="PMD def bamou"
        className={compact ? "h-8 w-auto" : "h-11 w-auto"}
        width={1115}
        height={447}
      />
    </Link>
  );
}

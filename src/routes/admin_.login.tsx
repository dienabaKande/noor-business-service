import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, Store } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { frMessage } from "@/lib/errors";

export const Route = createFileRoute("/admin_/login")({
  head: () => ({
    meta: [
      { title: "Connexion équipe — Back-office NOOR BUSINESS SERVICE" },
      { name: "description", content: "Accès réservé à l'équipe NOOR BUSINESS SERVICE : gestion du catalogue, des commandes et des livraisons." },
      { property: "og:title", content: "Connexion équipe — NOOR BUSINESS SERVICE" },
      { property: "og:description", content: "Espace d'administration NOOR BUSINESS SERVICE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const { user, isStaff, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user && isStaff) navigate({ to: "/admin" });
  }, [user, isStaff, loading, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      toast.success("Connexion équipe réussie");
    } catch (err) {
      toast.error("Connexion impossible", { description: frMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4 py-16 text-ink-foreground">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-ember">
          <ShieldCheck className="size-4" strokeWidth={1.75} /> Back-office
        </div>
        <h1 className="display mt-4 text-4xl leading-none tracking-tight">NOOR BUSINESS SERVICE · Équipe</h1>
        <p className="mt-2 text-sm text-ink-foreground/60">
          Espace réservé aux administrateurs, managers et support. Les clients se connectent depuis la boutique.
        </p>

        {user && !isStaff && !loading ? (
          <div className="mt-6 rounded-xl border border-white/15 bg-white/5 p-4 text-sm">
            <p>Le compte {user.email} n'a pas d'accès équipe.</p>
            <button type="button" onClick={() => signOut()} className="mt-3 font-semibold text-ember">
              Changer de compte
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-3">
            <Field label="Email professionnel" type="email" value={email} onChange={setEmail} />
            <Field label="Mot de passe" type="password" value={password} onChange={setPassword} />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-ember py-3 text-sm font-semibold text-ember-foreground disabled:opacity-50"
            >
              {busy ? "Vérification…" : "Accéder au back-office"}
            </button>
          </form>
        )}

        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 text-sm text-ink-foreground/60 hover:text-ink-foreground"
        >
          <Store className="size-4" strokeWidth={1.75} /> Retour à la boutique
        </Link>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-foreground/50">{label}</span>
      <input
        type={type}
        value={value}
        required
        onChange={(e) => {
          e.target.setCustomValidity("");
          onChange(e.target.value);
        }}
        onInvalid={(e) => e.currentTarget.setCustomValidity(`Veuillez renseigner le champ « ${label} ».`)}
        className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-ink-foreground outline-none focus:border-ember"
      />
    </label>
  );
}

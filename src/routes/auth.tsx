import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { frMessage } from "@/lib/errors";
import { Logo } from "@/components/site/brand";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — PMD Sénégal" },
      { name: "description", content: "Connectez-vous à votre compte PMD pour suivre vos commandes et vos livraisons." },
      { property: "og:title", content: "Connexion — PMD" },
      { property: "og:description", content: "Accédez à votre espace client PMD." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate({ to: "/compte" });
  }, [user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName, phone },
          },
        });
        if (error) throw error;
        toast.success("Compte créé", { description: "Vous pouvez maintenant commander." });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Bienvenue !");
      }
    } catch (err) {
      toast.error(mode === "signup" ? "Inscription impossible" : "Connexion impossible", {
        description: frMessage(err),
      });
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Connexion Google impossible");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/compte" });
  };

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-4 py-14">
      <div className="w-full rounded-2xl border-2 border-ink bg-card p-8">
        <Logo />
        <h1 className="display mt-6 text-4xl font-extrabold leading-none tracking-tighter">
          {mode === "login" ? "Connexion" : "Créer un compte"}
        </h1>

        <button
          type="button"
          onClick={google}
          className="mt-6 w-full rounded-full border-2 border-ink py-2.5 font-semibold transition-colors hover:bg-ink hover:text-ink-foreground"
        >
          Continuer avec Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <>
              <Input label="Nom complet" value={fullName} onChange={setFullName} required />
              <Input label="Téléphone" value={phone} onChange={setPhone} placeholder="+221 77 000 00 00" />
            </>
          )}
          <Input label="Email" type="email" value={email} onChange={setEmail} required />
          <Input label="Mot de passe" type="password" value={password} onChange={setPassword} required />
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-ember py-3 font-semibold text-ember-foreground disabled:opacity-50"
          >
            {busy ? "Patientez…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="mt-5 w-full text-sm text-muted-foreground hover:text-ember"
        >
          {mode === "login" ? "Pas encore de compte ? S'inscrire" : "Déjà inscrit ? Se connecter"}
        </button>

        <Link
          to="/admin/login"
          className="mt-4 block border-t border-ink/10 pt-4 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground hover:text-ember"
        >
          Espace équipe PMD
        </Link>
      </div>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm outline-none focus:border-ember"
      />
    </label>
  );
}

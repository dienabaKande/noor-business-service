import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/suivi")({
  head: () => ({
    meta: [
      { title: "Suivre ma commande — NOOR BUSINESS SERVICE" },
      { name: "description", content: "Retrouvez votre commande avec son numéro et votre téléphone." },
    ],
  }),
  component: SuiviPage,
});

function SuiviPage() {
  const navigate = useNavigate();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNumber = number.trim();
    if (!trimmedNumber || !phone.trim()) return;
    sessionStorage.setItem(`track_phone_${trimmedNumber}`, phone.trim());
    navigate({ to: "/commande/$number", params: { number: trimmedNumber } });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-24">
      <h1 className="display text-4xl tracking-tight">Suivre ma commande</h1>
      <p className="mt-3 text-muted-foreground">
        Entrez votre numéro de commande (ex. NBS-XXXXX) et le téléphone utilisé pour commander.
      </p>
      <form className="mt-6 flex flex-col gap-3" onSubmit={submit}>
        <input
          type="text"
          required
          placeholder="Numéro de commande (NBS-...)"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          className="rounded-xl border-2 border-ink/15 px-4 py-2.5 text-sm"
        />
        <input
          type="tel"
          required
          placeholder="+221 77 161 39 07"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-xl border-2 border-ink/15 px-4 py-2.5 text-sm"
        />
        <button type="submit" className="rounded-full bg-ink px-6 py-2.5 font-semibold text-ink-foreground">
          Voir ma commande
        </button>
      </form>
    </div>
  );
}

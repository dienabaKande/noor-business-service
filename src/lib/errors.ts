type SupabaseLikeError = {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
  status?: number;
};

const MESSAGES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, "Email ou mot de passe incorrect."],
  [/email not confirmed/i, "Votre email n'est pas encore confirmé."],
  [/user already registered|already been registered/i, "Un compte existe déjà avec cet email."],
  [/password should be at least/i, "Le mot de passe doit contenir au moins 6 caractères."],
  [/unable to validate email|invalid email/i, "Adresse email invalide."],
  [/email rate limit|too many requests|rate limit/i, "Trop de tentatives. Réessayez dans quelques minutes."],
  [/signups not allowed|signup is disabled/i, "Les inscriptions sont temporairement fermées."],
  [/unsupported provider/i, "Ce mode de connexion n'est pas disponible pour le moment."],
  [/auth session missing|jwt expired|invalid claim/i, "Votre session a expiré. Reconnectez-vous."],
  [/row-level security|permission denied|not authorized|403/i, "Vous n'avez pas les droits nécessaires pour cette action."],
  [/duplicate key|already exists|unique constraint/i, "Cet élément existe déjà."],
  [/violates foreign key/i, "Élément lié introuvable ou déjà supprimé."],
  [/not-null|null value in column/i, "Un champ obligatoire est manquant."],
  [/invalid input value for enum/i, "Une valeur sélectionnée n'est pas valide."],
  [/payload too large|exceeded the maximum allowed size/i, "Le fichier est trop volumineux."],
  [/mime type|invalid file type/i, "Format de fichier non pris en charge."],
  [/failed to fetch|network|networkerror|load failed/i, "Connexion internet instable. Vérifiez votre réseau et réessayez."],
  [/timeout|timed out/i, "Le serveur met trop de temps à répondre. Réessayez."],
  [/no rows|pgrst116/i, "Élément introuvable."],
];

/** Traduit une erreur technique en message clair pour le client. */
export function frMessage(error: unknown, fallback = "Une erreur est survenue. Réessayez dans un instant."): string {
  if (!error) return fallback;
  const e = (typeof error === "object" ? error : { message: String(error) }) as SupabaseLikeError;
  const raw = [e.message, e.details, e.hint, e.code].filter(Boolean).join(" ");
  if (!raw) return fallback;
  for (const [pattern, message] of MESSAGES) {
    if (pattern.test(raw)) return message;
  }
  return fallback;
}

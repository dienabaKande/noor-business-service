/** Enregistre le service worker (PWA + mode hors-ligne). */
export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (!import.meta.env.PROD) return; // évite d'interférer avec le rechargement à chaud en dev
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* silencieux : l'app fonctionne sans PWA */
    });
  });
}

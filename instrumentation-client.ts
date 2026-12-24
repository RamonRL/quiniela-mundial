/**
 * Sentry no se carga con la página (eran ~30 KB y medio segundo de CPU en un
 * móvil normal): con sesión iniciada, cuando el navegador queda libre; en las
 * visitas públicas, solo si ocurre un error. Lo ocurrido antes se guarda y se envía.
 */
if (typeof window !== "undefined") {
  const early: unknown[] = [];
  const signedIn = /(^|; )sb-[^=]*auth-token/.test(document.cookie);
  let loading = false;
  const start = () => {
    if (loading) return;
    loading = true;
    import("@/lib/sentry-client")
      .then(({ capture }) => {
        window.removeEventListener("error", onError);
        window.removeEventListener("unhandledrejection", onRejection);
        early.forEach(capture);
      })
      .catch(() => {
        loading = false;
      });
  };
  const keep = (error: unknown) => {
    early.push(error);
    start();
  };
  const onError = (e: ErrorEvent) => keep(e.error ?? e.message);
  const onRejection = (e: PromiseRejectionEvent) => keep(e.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  if (signedIn) window.addEventListener("load", () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 1500)), { once: true });
}

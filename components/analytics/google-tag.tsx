import Script from "next/script";

/**
 * Etiqueta base de Google (gtag.js) de la cuenta de Google Ads. Sirve para
 * medición general y remarketing. La conversión "Registro" (evento con su
 * `send_to: AW-.../label`) se añadirá aparte cuando se cablee.
 *
 * El ID es público por diseño (viaja al navegador). Configurable por env por
 * si cambia la cuenta; con fallback al ID actual.
 *
 * El script (~150 KB) se descarga con la primera interacción o a los 6 s: así
 * no compite con la carga de la página en móviles modestos.
 *
 * RGPD: Consent Mode v2 con todo denegado por defecto en EEE/RU/CH (abajo).
 * El banner lo pone la CMP de Google al activar AdSense (PUBLICIDAD.md §8).
 */
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ?? "AW-18204443409";

/**
 * Consent Mode v2: en EEE, Reino Unido y Suiza todo empieza denegado hasta
 * que el banner de consentimiento de Google (CMP de AdSense, "Privacidad y
 * mensajes") lo actualice. Fuera de esas regiones (México, Centroamérica)
 * se mantiene el comportamiento por defecto.
 */
const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IS", "IE", "IT", "LV", "LI", "LT", "LU",
  "MT", "NL", "NO", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB", "CH",
];

export function GoogleTag() {
  if (!GOOGLE_ADS_ID) return null;
  return (
    <Script id="gtag-init" strategy="lazyOnload">
      {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', region: ${JSON.stringify(CONSENT_REGIONS)}, wait_for_update: 500 });
gtag('js', new Date());
gtag('config', '${GOOGLE_ADS_ID}');
(function () {
  var evs = ['pointerdown', 'keydown', 'scroll'], done = false;
  function load() {
    if (done) return;
    done = true;
    evs.forEach(function (e) { removeEventListener(e, load); });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}';
    document.head.appendChild(s);
  }
  evs.forEach(function (e) { addEventListener(e, load, { passive: true }); });
  setTimeout(load, 6000);
})();`}
    </Script>
  );
}

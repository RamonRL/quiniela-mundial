/**
 * DÍA DEL LANZAMIENTO · Configura Supabase Auth de PRODUCCIÓN para QuiniFut:
 * remitente noreply@quinifut.com (Resend), plantillas con la marca nueva,
 * site_url y URLs de redirección de quinifut.com (se conservan las de
 * quinielamundial.es mientras dure la redirección).
 *
 * No ejecutar antes del lanzamiento: los usuarios de la v1 recibirían ya
 * correos de QuiniFut. Requiere SUPABASE_ACCESS_TOKEN y RESEND_API_KEY.
 *
 *   pnpm tsx --env-file=.env.local scripts/v2/launch-auth-config.ts --yes
 */
import templates from "../../supabase/auth-email-templates.json";

const PROD = "yrdbjwyvojsmeajcrdli";
if (!process.argv.includes("--yes")) {
  console.error("Esto cambia la configuración de Auth de PRODUCCIÓN. Repite con --yes el día del lanzamiento.");
  process.exit(1);
}

const URL_AUTH = `https://api.supabase.com/v1/projects/${PROD}/config/auth`;
const headers = { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, "content-type": "application/json" };

// Copia de la configuración actual para poder deshacer (docs/v2/LANZAMIENTO.md, marcha atrás).
const before = await fetch(URL_AUTH, { headers });
if (!before.ok) {
  console.error(`No se pudo leer la configuración actual (${before.status}); no se cambia nada.`);
  process.exit(1);
}
const backup = `auth-config-backup-${Date.now()}.json`;
(await import("node:fs")).writeFileSync(backup, JSON.stringify(await before.json(), null, 2));
console.log(`Configuración anterior guardada en ${backup} (contiene secretos: no la subas al repo).`);

const res = await fetch(URL_AUTH, {
  method: "PATCH",
  headers,
  body: JSON.stringify({
    ...templates,
    smtp_host: "smtp.resend.com",
    smtp_port: "465",
    smtp_user: "resend",
    smtp_pass: process.env.RESEND_API_KEY,
    smtp_admin_email: "noreply@quinifut.com",
    smtp_sender_name: "QuiniFut",
    mailer_otp_length: 6,
    site_url: "https://quinifut.com",
    uri_allow_list: [
      "https://quinifut.com/**",
      "https://www.quinifut.com/**",
      "https://quinielamundial.es/auth/callback",
      "https://www.quinielamundial.es/auth/callback",
      "http://localhost:3000/**",
    ].join(","),
  }),
});
const body = await res.json();
console.log(res.ok ? `OK · ${body.smtp_sender_name} <${body.smtp_admin_email}> · ${body.site_url}` : `ERROR ${res.status}: ${JSON.stringify(body)}`);
process.exit(res.ok ? 0 : 1);

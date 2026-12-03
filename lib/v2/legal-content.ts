/**
 * Textos legales de QuiniFut (es-MX principal; titular en España).
 *
 * ⚠️ BORRADOR PENDIENTE DE REVISIÓN POR UN ABOGADO antes del lanzamiento
 * (docs/v2/PLAN.md). Considera RGPD/LOPDGDD/LSSI (España/UE), LFPDPPP y Ley
 * Federal de Protección al Consumidor (México). Mientras LEGAL_REVIEWED sea
 * false, fuera de producción se muestra un aviso de borrador.
 */
import { BRAND } from "@/lib/brand";
import { LEGAL_OWNER } from "@/lib/legal";

export const LEGAL_REVIEWED = false;

/** Con AdSense activado (PUBLICIDAD.md §8) la política de cookies describe los anuncios. */
const ADS_ENABLED = Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT);

export type LegalSection = { title: string; body: string[] };
export type LegalDoc = { slug: string; title: string; description: string; sections: LegalSection[] };

const site = BRAND.domain;
const owner = LEGAL_OWNER.fullName;
const email = LEGAL_OWNER.email;

export const TERMS: LegalDoc = {
  slug: "terminos",
  title: "Términos y condiciones",
  description: `Condiciones de uso de ${BRAND.name}: naturaleza del servicio (no es una plataforma de apuestas), cuentas, planes de pago, reembolsos y responsabilidad.`,
  sections: [
    {
      title: "1. Quiénes somos y aceptación",
      body: [
        `${BRAND.name} (${site}, sus aplicaciones y servicios relacionados, el «Servicio») es operado por ${owner} (ver Aviso legal). Al crear una cuenta o usar el Servicio aceptas estos términos. Si no estás de acuerdo, no uses el Servicio.`,
      ],
    },
    {
      title: "2. Naturaleza del servicio: no es una plataforma de apuestas",
      body: [
        `${BRAND.name} es exclusivamente una herramienta de software (SaaS) para registrar pronósticos deportivos entre grupos de personas, calcular puntos y mostrar clasificaciones.`,
        `${BRAND.name} no es una aplicación de apuestas ni un casino en línea. No recibe dinero de apuestas, no organiza sorteos ni concursos, no entrega premios en efectivo ni en especie y no actúa como intermediario de pagos entre usuarios.`,
        "Cualquier acuerdo que los participantes de una quiniela tomen entre sí queda fuera del Servicio y es responsabilidad exclusiva de ellos. Está prohibido usar el Servicio para organizar apuestas o juegos con dinero.",
        "Los pagos que se realizan en el Servicio corresponden únicamente a funciones del software (por ejemplo, más participantes o herramientas para empresas).",
      ],
    },
    {
      title: "3. Requisitos de uso",
      body: [
        "Debes tener al menos 16 años. Si eres menor de edad según la ley de tu país, necesitas la autorización de tu madre, padre o tutor.",
        "Eres responsable de la actividad de tu cuenta y de mantener seguro el acceso a tu correo o al proveedor con el que inicias sesión.",
      ],
    },
    {
      title: "4. Uso aceptable",
      body: [
        "No está permitido: publicar contenido ilegal, ofensivo, discriminatorio o que infrinja derechos de terceros; anunciar o promocionar apuestas, casinos, loterías o premios en dinero; suplantar a otras personas; automatizar el acceso, extraer datos de forma masiva o intentar vulnerar la seguridad del Servicio.",
        "Podemos moderar o retirar contenidos y suspender cuentas que incumplan estas normas.",
      ],
    },
    {
      title: "5. Contenido que subes",
      body: [
        "Mantienes la titularidad del contenido que subes (nombres de quinielas, avisos, logotipos, imágenes, avatares). Nos concedes una licencia gratuita, mundial y no exclusiva para alojarlo, reproducirlo y mostrarlo solo para operar el Servicio, mientras esté publicado.",
        "Declaras que tienes derecho a usar ese contenido y nos mantendrás indemnes frente a reclamaciones de terceros derivadas de él. Si crees que un contenido infringe tus derechos, escríbenos a " + email + " y lo revisaremos y, en su caso, lo retiraremos.",
      ],
    },
    {
      title: "6. Planes de pago",
      body: [
        "El uso básico es gratuito (hasta 10 participantes por quiniela). Los planes de pago amplían la capacidad de una quiniela y desbloquean funciones durante un torneo (por ejemplo, el Clausura 2027). Son pagos únicos, no suscripciones.",
        "En la web, los pagos los procesa Paddle.com, que actúa como revendedor autorizado (merchant of record) y emite la factura; se aplican sus condiciones de compra. Los precios se muestran en la moneda local cuando está disponible e incluyen o detallan los impuestos aplicables.",
        "En las aplicaciones móviles, las compras se realizan a través de Apple App Store o Google Play y se rigen por sus condiciones.",
        "Las empresas pueden contratar por factura y transferencia bancaria (ver sección 8).",
      ],
    },
    {
      title: "7. Reembolsos",
      body: [
        "Si no estás satisfecho, puedes solicitar el reembolso dentro de los 14 días naturales siguientes a la compra escribiendo a " + email + " o a través de Paddle. Al tratarse de un servicio digital que se activa al momento, podremos denegarlo si la quiniela ya ha usado la capacidad adquirida (por ejemplo, si tiene más participantes que los del plan gratuito), salvo que la ley aplicable disponga otra cosa.",
        "Las compras hechas dentro de las aplicaciones se reembolsan según las políticas de Apple o Google.",
        "Esto no limita los derechos que te reconozca la normativa de protección al consumidor de tu país.",
      ],
    },
    {
      title: "8. Clientes corporativos",
      body: [
        "Las empresas pueden contratar planes para grupos grandes o a medida, con pago por factura. Las condiciones específicas (participantes, funciones, plazos) se acuerdan por escrito y prevalecen sobre estos términos en lo que regulen.",
      ],
    },
    {
      title: "9. Propiedad intelectual y marcas de terceros",
      body: [
        `El software, el diseño y la marca ${BRAND.name} pertenecen a su titular.`,
        `${BRAND.name} no está afiliada, respaldada ni patrocinada por la Liga MX, la Federación Mexicana de Futbol, la FIFA ni ninguna otra liga, federación o club. Los nombres de equipos y competiciones se usan solo de forma descriptiva para identificar los partidos. No usamos escudos ni logotipos oficiales.`,
      ],
    },
    {
      title: "10. Datos deportivos y disponibilidad",
      body: [
        "Los calendarios, marcadores y resultados proceden de proveedores externos y pueden contener errores o retrasos. Podemos corregirlos y recalcular los puntos en consecuencia.",
        "El Servicio se ofrece «tal cual» y «según disponibilidad». No garantizamos que funcione sin interrupciones. En la medida permitida por la ley, no respondemos de daños indirectos ni de decisiones tomadas por los usuarios a partir de la información del Servicio.",
      ],
    },
    {
      title: "11. Baja y eliminación de la cuenta",
      body: [
        "Puedes eliminar tu cuenta en cualquier momento desde la sección Cuenta o escribiéndonos. Podemos suspender o cerrar cuentas que incumplan estos términos.",
      ],
    },
    {
      title: "12. Cambios",
      body: ["Podemos actualizar estos términos. Si los cambios son relevantes, te avisaremos en el Servicio o por correo antes de que entren en vigor."],
    },
    {
      title: "13. Ley aplicable",
      body: [
        "Estos términos se rigen por la ley española. Si eres consumidor, conservas los derechos y la protección que te otorgue la ley de tu país de residencia (en México, la Ley Federal de Protección al Consumidor, y puedes acudir a la Profeco) y podrás reclamar ante los tribunales de tu domicilio.",
      ],
    },
  ],
};

export const PRIVACY: LegalDoc = {
  slug: "privacidad",
  title: "Aviso de privacidad",
  description: `Cómo ${BRAND.name} trata tus datos personales: qué datos, para qué, con quién y tus derechos.`,
  sections: [
    {
      title: "1. Responsable",
      body: [`${owner} (datos completos en el Aviso legal). Contacto para privacidad: ${email}.`],
    },
    {
      title: "2. Datos que tratamos",
      body: [
        "Cuenta: correo electrónico, apodo, avatar (opcional) e identificador de inicio de sesión (correo o Google).",
        "Uso del servicio: quinielas a las que perteneces, pronósticos, puntos, mensajes de chat y preferencias (por ejemplo, zona horaria).",
        "Técnicos: país aproximado (a partir de la IP), fecha del último acceso, registros de errores.",
        "Pagos: los datos de pago los trata Paddle (o Apple/Google en las apps); nosotros solo recibimos el identificador de la compra, el plan y el país.",
      ],
    },
    {
      title: "3. Para qué los usamos y base legal",
      body: [
        "Prestar el servicio que solicitas (crear quinielas, calcular puntos, mostrar rankings): ejecución del contrato.",
        "Seguridad, prevención de abusos y corrección de errores: interés legítimo.",
        "Cumplir obligaciones fiscales y contables de las compras: obligación legal.",
        "Comunicaciones sobre tu cuenta y avisos del servicio: ejecución del contrato. Comunicaciones comerciales: solo con tu consentimiento, que puedes retirar en cualquier momento.",
        "Publicidad (si en el futuro mostramos anuncios en el plan gratuito): con tu consentimiento cuando la ley lo exija, gestionado mediante un banner de consentimiento.",
      ],
    },
    {
      title: "4. Quién más accede a los datos (encargados)",
      body: [
        "Usamos proveedores que tratan datos por nuestra cuenta y bajo contrato: Supabase (base de datos y autenticación), Vercel (alojamiento web), Cloudflare (red de distribución y almacenamiento de archivos), Sentry (registro de errores) y Paddle (pagos). Los proveedores de datos deportivos no reciben datos personales.",
        "Algunos de ellos están fuera del Espacio Económico Europeo o de México; en esos casos las transferencias se amparan en cláusulas contractuales tipo u otras garantías adecuadas.",
        "No vendemos tus datos personales.",
      ],
    },
    {
      title: "5. Qué ven otros usuarios",
      body: [
        "Los miembros de tus quinielas ven tu apodo, avatar, puntos y, una vez cerrado cada partido, tus pronósticos. Tu correo no se muestra a otros usuarios.",
      ],
    },
    {
      title: "6. Conservación",
      body: [
        "Mientras tengas la cuenta activa. Si la eliminas, borramos o anonimizamos tus datos en un plazo razonable, salvo los que debamos conservar por obligación legal (por ejemplo, datos de facturación).",
      ],
    },
    {
      title: "7. Tus derechos",
      body: [
        `Puedes ejercer tus derechos de acceso, rectificación, cancelación/supresión y oposición (derechos ARCO), así como limitación y portabilidad, escribiendo a ${email}. Responderemos en los plazos legales.`,
        "Si estás en la Unión Europea, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es). Si estás en México, ante la autoridad competente en materia de protección de datos personales.",
      ],
    },
    {
      title: "8. Menores",
      body: ["El servicio no está dirigido a menores de 16 años. Si detectamos una cuenta de un menor sin autorización, la eliminaremos."],
    },
    {
      title: "9. Cambios",
      body: ["Publicaremos aquí cualquier cambio en este aviso e indicaremos la fecha de actualización."],
    },
  ],
};

export const COOKIES: LegalDoc = {
  slug: "cookies",
  title: "Política de cookies",
  description: `Qué cookies y tecnologías similares usa ${BRAND.name} y cómo gestionarlas.`,
  sections: [
    {
      title: "1. Cookies necesarias",
      body: [
        "Sesión: mantienen tu inicio de sesión (cookies «sb-…» de Supabase). Sin ellas no podrías usar tu cuenta.",
        "Preferencias: recuerdan ajustes como el tema o el estado del menú.",
        "Estas cookies no requieren consentimiento porque son imprescindibles para el servicio que pides.",
      ],
    },
    {
      title: "2. Analítica",
      body: ["Usamos una analítica de visitas que no instala cookies ni identifica a las personas usuarias."],
    },
    {
      title: "3. Medición de campañas y publicidad",
      body: ADS_ENABLED
        ? [
            "Mostramos anuncios de Google AdSense en el plan gratuito. Google y sus socios pueden usar cookies e identificadores para mostrar anuncios, limitar cuántas veces ves uno y medir su rendimiento; si das tu consentimiento, también para personalizarlos según tus intereses.",
            "En el Espacio Económico Europeo, Reino Unido y Suiza te pedimos el consentimiento previo mediante el banner de privacidad de Google; puedes cambiar tu elección en cualquier momento desde el enlace «Privacidad y cookies» de ese banner. Sin consentimiento, los anuncios no son personalizados.",
            "Cómo usa Google los datos de los sitios de sus socios: https://policies.google.com/technologies/partner-sites. Puedes desactivar la personalización en https://adssettings.google.com.",
            "Las quinielas con Pase 20 o superior no muestran anuncios. Dentro de la app no se usa AdSense.",
            "Usamos además la etiqueta de Google Ads para medir nuestras campañas (por ejemplo, cuántas personas se registran tras ver un anuncio de QuiniFut), con las mismas reglas de consentimiento.",
          ]
        : [
            "No mostramos publicidad en QuiniFut.",
            "Usamos la etiqueta de Google Ads para medir nuestras campañas (por ejemplo, cuántas personas se registran tras ver un anuncio de QuiniFut). En el Espacio Económico Europeo, Reino Unido y Suiza funciona sin cookies publicitarias hasta que des tu consentimiento.",
            "Si en el futuro mostramos anuncios en el plan gratuito, te pediremos el consentimiento previo cuando la ley lo exija y actualizaremos esta política.",
          ],
    },
    {
      title: "4. Cómo gestionarlas",
      body: ["Puedes borrar o bloquear las cookies desde la configuración de tu navegador. Si bloqueas las necesarias, no podrás iniciar sesión."],
    },
  ],
};

export const LEGAL_NOTICE: LegalDoc = {
  slug: "aviso-legal",
  title: "Aviso legal",
  description: `Datos identificativos del titular de ${BRAND.name}.`,
  sections: [
    {
      title: "1. Titular",
      body: [
        `Titular: ${owner}. NIF: ${LEGAL_OWNER.dni}. Domicilio: ${LEGAL_OWNER.address}, ${LEGAL_OWNER.country}. Correo: ${email}.`,
      ],
    },
    {
      title: "2. Objeto",
      body: [
        `${site} ofrece una herramienta de software para organizar quinielas de pronósticos deportivos entre amigos, familias y empresas, sin apuestas ni premios. Su uso se rige por los Términos y condiciones.`,
      ],
    },
    {
      title: "3. No afiliación",
      body: [`${BRAND.name} no está afiliada, respaldada ni patrocinada por ninguna liga, federación o club.`],
    },
    {
      title: "4. Propiedad intelectual",
      body: ["Los contenidos propios del sitio (software, textos, diseño, marca) pertenecen a su titular. Queda prohibida su reproducción sin autorización."],
    },
  ],
};

export const FAQ: { q: string; a: string }[] = [
  { q: `¿${BRAND.name} es una casa de apuestas?`, a: `No. ${BRAND.name} es una herramienta para hacer quinielas entre amigos y competir por puntos en un ranking. No hay apuestas, no se juega dinero y no gestionamos dinero de nadie.` },
  { q: "¿Hay premios?", a: `No. ${BRAND.name} no entrega premios de ningún tipo. Se compite por puntos y por el primer lugar del ranking de tu quiniela.` },
  { q: "¿Cuánto cuesta?", a: "Es gratis hasta 10 participantes por quiniela. Si tu grupo es más grande, puedes ampliarla con un pago único por torneo (20, 50, 100 o 250 participantes). Las empresas pueden pedir un plan a medida." },
  { q: "¿Qué pago exactamente?", a: "Solo funciones del software: más participantes y herramientas para grupos y empresas. Nada de lo que pagas va a otros usuarios." },
  { q: "¿Cómo se puntúa?", a: "En modo Marcador: 5 puntos por el marcador exacto, 3 por acertar el ganador (o empate) y los goles de un equipo, 2 por acertar solo el ganador o empate y 1 por acertar los goles de un equipo. En modo Solo ganador: 1 punto por acertar local, empate o visitante. Cuenta el resultado a los 90 minutos." },
  { q: "¿Hasta cuándo puedo pronosticar?", a: "Depende de la quiniela: hasta el inicio de cada partido o hasta el primer partido de la jornada. Los pronósticos de los demás se ven cuando cierra cada partido." },
  { q: "¿Qué ligas hay?", a: "Empezamos con la Liga MX (Clausura 2027). Iremos añadiendo ligas de Centroamérica." },
  { q: `¿${BRAND.name} es oficial de la Liga MX?`, a: `No. ${BRAND.name} no está afiliada ni patrocinada por ninguna liga, federación o club.` },
  { q: "¿Cómo borro mi cuenta?", a: "Desde la sección Cuenta o escribiéndonos. Borraremos tus datos salvo los que debamos conservar por ley." },
];

export const LEGAL_DOCS = [TERMS, PRIVACY, COOKIES, LEGAL_NOTICE];

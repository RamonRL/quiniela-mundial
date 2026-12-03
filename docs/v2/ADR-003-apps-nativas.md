# ADR-003 — Apps en App Store y Google Play

Estado: **propuesto** · 2026-12-02 · Fase 3 (no bloquea el MVP web)

## 1. Opciones

| | **Capacitor (recomendado)** | Expo / React Native |
|---|---|---|
| Reutilización de la UI | Total: la misma app web, con el estilo visual que gustó | Nula: hay que reescribir las pantallas en RN |
| Lógica compartida | Toda | `lib/scoring`, tipos y cliente de API |
| Tiempo hasta las tiendas | Semanas | Meses |
| Sensación nativa | Buena con cuidado (transiciones, hápticos, safe areas) | Excelente |
| Riesgo de rechazo de Apple (4.2 "minimum functionality") | Medio: se mitiga con funciones nativas reales (§3) | Bajo |
| Mantenimiento | Un código | Dos UIs |

**Decisión: Capacitor.** El activo del producto es la experiencia visual de la web y somos un equipo de una persona.

## 2. Modo de empaquetado

Hay dos variantes de Capacitor:

1. **Bundle estático local** que consume la API y los JSON del CDN. Arranca más rápido, funciona sin red y Apple lo ve con mejores ojos. Pero obliga a separar la parte autenticada de la app en un cliente exportable estáticamente (sin RSC ni server actions). **Es una reescritura del front autenticado.**
2. **Web remota** (`server.url = https://quinifut.com`) con plugins nativos. Reutilización total y las actualizaciones se publican sin pasar por revisión.

**Recomendación: empezar por (2)** con estas condiciones:
- Pantalla offline propia empaquetada (no la del navegador) y splash nativo.
- Navegación nativa (sin barra de URL, gesto atrás en Android).
- Todas las funciones de §3 desde la primera versión.
- La arquitectura de ADR-001 (JSON en CDN y lógica del directo en cliente) deja preparado el camino a (1) si Apple rechaza (2) o si el arranque es lento. La parte que más pesa (directo y ranking) ya será de cliente.

## 3. Requisitos de las tiendas

| Requisito | Implementación |
|---|---|
| Notificaciones push | `@capacitor/push-notifications` + FCM (Android) y APNs (iOS). Envío desde el servidor con FCM HTTP v1. Tipos: recordatorio 2 h antes del cierre de jornada con pronósticos pendientes, gol en un partido en el que tienes pronóstico, resultado de la jornada en tu quiniela. Tabla `app.push_tokens(user_id, token, platform, updated_at)`. El envío masivo en un gol se hace en lotes desde el cron, no por usuario. |
| Deep links / universal links | `quinifut.com/i/CODIGO` → `/.well-known/apple-app-site-association` y `/.well-known/assetlinks.json` (servidos como estáticos) + `@capacitor/app` `appUrlOpen` |
| Compartir nativo | `@capacitor/share` (invitación con enlace y QR) |
| Splash e iconos | `@capacitor/splash-screen` + `@capacitor/assets` |
| Sign in with Apple | **Obligatorio** en iOS, porque se mantiene el login con Google de la v1 (D4). Supabase `signInWithIdToken` con proveedor Apple (plugin nativo de Sign in with Apple). Google en la app: login nativo + `signInWithIdToken`, porque el OAuth en WebView está bloqueado por Google. Requiere configurar Apple Services ID y su clave en Supabase Auth. |
| Login por email en la app | El enlace mágico abriría el navegador. En la app se usa el **código OTP** que la v1 ya soporta (`verifyOtp` en `login/actions.ts`). |
| Borrado de cuenta en la app | Ajustes → "Eliminar mi cuenta" → server action: anonimiza `profiles` (`deleted_at`, nick "Usuario eliminado"), borra pronósticos, push tokens y avatar, y llama a `auth.admin.deleteUser`. También en la web y con URL pública para la ficha de Google Play. |
| Privacidad (App Store) / Seguridad de datos (Play) | Datos: email, nick, avatar, pronósticos, IDs de dispositivo para push, diagnósticos (Sentry), y datos de publicidad solo si se activa AdMob. Sin rastreo entre apps en v1 → **sin ATT** hasta que haya anuncios personalizados. |
| Clasificación de edad | Cuestionario IARC (Play) y de Apple: **sin juegos de azar simulados ni reales**, sin contenido de apuestas. Mensajería entre usuarios (chat) → se declara y se aplica moderación (ya existe). |
| Política de concursos | QuiniFut **no organiza concursos ni entrega premios** (Apple 5.3, Google "Real-money gambling, games and contests"). Si algún día los hubiera: bases oficiales, gratuitos, y "Apple/Google no es patrocinador". |
| Texto de la ficha | Primera línea de la descripción: "Quinielas de fútbol entre amigos, gratis y sin apuestas. QuiniFut no gestiona dinero ni entrega premios." Categoría: **Deportes** (no "Juegos de casino"). |

## 4. Consecuencias
- Proyectos `ios/` y `android/` en el repo (`apps/mobile/` con `capacitor.config.ts`).
- Cuentas: Apple Developer (99 $/año) y Google Play (25 $ una vez). **Coste nuevo, necesito tu OK en la Fase 3.**
- La PWA web sigue existiendo (manifest actual adaptado a QuiniFut).

## Anuncios dentro de la app

La web oculta AdSense cuando el user agent contiene `QuiniFutApp` (`components/v2/ad-slot.tsx`): AdSense no se permite en
WebViews. La app de Capacitor debe configurar `appendUserAgent: "QuiniFutApp/<versión>"` en `capacitor.config.ts`; los
anuncios dentro de la app irán con AdMob (plugin nativo), en las mismas ubicaciones y con las mismas reglas (sin anuncios con
Pase 20+). Ver PUBLICIDAD.md §8.

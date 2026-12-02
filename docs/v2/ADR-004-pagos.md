# ADR-004 — Pagos: Paddle en la web, IAP en las apps y entitlements únicos

Estado: **propuesto** · 2026-12-02 · Precios pendientes de tu confirmación (D3)

## 1. Situación actual (v1)
- `lib/paddle.ts`: un `priceId` por tier (`team-50/100/250`) en €, con el precio tachado como marco de descuento.
- `lib/paddle-upgrade.ts`: el webhook o el finalize del cliente sube `leagues.tier` y guarda `paid_tx_id` (único → idempotente).
- El tier vive **dentro de la liga**, acoplado a Paddle.

## 2. Reglas de las tiendas (a fecha de hoy, a verificar antes de la Fase 3)

| | Apple | Google |
|---|---|---|
| Desbloquear funciones digitales dentro de la app | IAP obligatorio (guideline 3.1.1) | Play Billing obligatorio |
| Enlace a pago externo | **EE. UU.**: permitido sin comisión desde la orden judicial de abril de 2025 (Epic v. Apple); Apple ha pedido poder cobrar hasta un 15 %, pendiente. **UE** (DMA), **Japón** y **Brasil**: permitido con entitlement y comisión. **Resto, incluidos México y Centroamérica: prohibido.** | **EE. UU.**: programa de enlaces externos con tarifa de servicio desde el 1 oct 2026 (10–20 %). México/CA: sin excepción aplicable a nuestro caso. |
| Ventas a empresas | **3.1.3(c) Enterprise Services**: si se vende directamente a organizaciones para sus empleados, puede cobrarse fuera de la app | Excepción análoga para ventas B2B fuera de la app |

Fuentes: [Stora — external purchase links 2026](https://stora.sh/blog/2026-05-16-apple-app-store-external-purchase-links-implementation-guide), [FKKS — external purchase developments](https://technologylaw.fkks.com/post/102mp7y/update-your-app-external-purchase-developments-for-apple-google), [Play Console — external content links (US)](https://support.google.com/googleplay/android-developer/answer/16470497?hl=en), [9to5Google](https://9to5google.com/2026/06/24/google-play-store-external-billing-june-30/). Son mayoritariamente fuentes secundarias con cifras que no coinciden entre sí. **Se revisan las guías oficiales justo antes de enviar las apps.**

Conclusión para nuestro mercado (MX/CA): **dentro de la app, IAP/Play Billing**. Las apps no muestran precios ni enlaces de pago de la web.

## 3. Decisión

- **Web**: Paddle (merchant of record), como ahora, con precios en MXN y USD.
- **Apps**: IAP y Play Billing a través de **RevenueCat** (según su tarifa conocida, gratis hasta ~2,5k $/mes de ingresos y después un 1 %; **a verificar**, sería un coste nuevo). Unifica recibos, renovaciones y webhooks de las dos tiendas.
- **Empresas**: factura con transferencia (Paddle Invoicing, o el flujo manual actual de `pending_payments`), contratada **fuera de la app**. En la app, una quiniela empresa ya pagada simplemente funciona (3.1.3(c) y multiplataforma 3.1.3(b)).
- **Un solo modelo de entitlements en nuestra BD**: el tier de una quiniela se resuelve igual venga de donde venga.

### Tabla `app.entitlements`
```text
id, pool_id (nullable: compra hecha antes de crear la quiniela), user_id (comprador),
tier ('team-50'|'team-100'|'team-250'|'enterprise'),
source ('paddle'|'app_store'|'play_store'|'invoice'|'manual'),
external_id  -- transaction_id de Paddle / original_transaction_id / purchase token / nº de factura
season_id (nullable), starts_at, ends_at (nullable), status ('active'|'refunded'|'expired'),
legacy_league_id (solo para el histórico de la v1), created_at,
unique(source, external_id)
```
- **Tier efectivo de una quiniela** = el mayor de sus entitlements `active` (o `free`). Es una función pura y testeada (`lib/entitlements.ts`), en el mismo patrón que `lib/league-tiers.ts`.
- **Webhooks**: `/api/paddle/webhook` (existe), `/api/revenuecat/webhook` (nuevo). Los dos insertan primero en `app.payment_events (provider, event_id)` con `ON CONFLICT DO NOTHING`. Si ya existía, responden 200 y terminan (idempotencia). Después hacen upsert del entitlement por `(source, external_id)`.
- Reembolsos y contracargos → `status='refunded'`. La quiniela vuelve a `free` y **no se expulsa a nadie**: solo se bloquean nuevas altas por encima del tope.
- Productos IAP: **no consumibles por quiniela** no encajan (son por cuenta). Se usan **consumibles** ("Pase 50 para una quiniela") que el servidor asigna a la quiniela elegida en el momento de la compra (`pool_id` en los metadatos de RevenueCat). Hay que validar con App Review que este patrón se acepta; es el que usan apps de grupos similares.

## 4. Duración del pase
**Por temporada (torneo)**: un Pase cubre la quiniela de Liga MX Clausura 2027. Así es coherente con la v1 (pase de Mundial) y con la competencia (Quinielero: pago por quiniela). Las suscripciones se descartan en el MVP: para grupos de amigos, la renovación automática genera fricción y reembolsos.

## 5. Precios (decididos 2026-12-02)

| Plan | Miembros | Precio por temporada | Tier interno |
|---|---|---|---|
| Estándar | hasta **10** | Gratis (con anuncios en Fase 4) | `free` |
| Pase 20 | hasta 20 | **19,99** | `team-20` (nuevo) |
| Pase 50 | hasta 50 | **44,99** | `team-50` |
| Pase 100 | hasta 100 | **89,99** | `team-100` |
| Pase 250 | hasta 250 | **179,99** | `team-250` |
| Enterprise | > 250 | Contacto (formulario → `commercial_leads` + Telegram), por factura | `enterprise` |

**Moneda: USD** (decidido 2026-12-02). En México se muestran *price overrides* de Paddle en MXN: **$349 / $799 / $1,599 / $3,199 MXN**, calculados a ~18 MXN/USD y terminados en 9. Se revisan si el tipo de cambio se mueve más de un 10 %. Centroamérica paga en USD.

Funciones por pase (decidido): **Pase 20** = más miembros y sin anuncios. Departamentos, anuncio fijado y CSV a partir del **Pase 50**; logo corporativo a partir del **Pase 100** (como en la v1). Se implementa en `lib/league-tiers.ts` añadiendo `team-20`, sin tocar `canUseDepartments`/`canUseBranding`. En IAP se usa el nivel de precio más cercano de cada tienda.

El plan gratuito baja de 20 a 10. Las quinielas de la v1 no existen en la v2, así que no hay que migrar ningún límite.

## 6. Implementación en la web
- Precios en MXN/USD como *price overrides* por país en los mismos `priceId` de Paddle (Paddle localiza la moneda por país).
- Las páginas de precios siguen siendo **estáticas y cacheables**: el precio localizado se pinta en el cliente con `Paddle.PricePreview()`, nunca leyendo la IP en el servidor.
- El checkout mantiene el flujo actual "pagar antes de crear" (`createPaidLeagueFromTransaction`), adaptado a `entitlements`.
- El texto del checkout incluye: "Pagas por funciones del software (más participantes y funciones para empresas). QuiniFut no gestiona apuestas, dinero entre usuarios ni premios."

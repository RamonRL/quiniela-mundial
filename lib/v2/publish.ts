/**
 * Publica JSON compartidos (calendario, en vivo, tabla) en R2 para servirlos
 * desde CDN sin tocar la BD (ADR-001 §3.1). Sin credenciales, no publica y
 * avisa: el sync sigue funcionando.
 */
import { AwsClient } from "aws4fetch";

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_DATA_BUCKET } = process.env;

const client =
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_DATA_BUCKET
    ? new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: "s3", region: "auto" })
    : null;

export async function publishJson(key: string, data: unknown, cacheControl: string): Promise<boolean> {
  return publishBytes(key, JSON.stringify(data), "application/json", cacheControl);
}

export async function publishBytes(key: string, body: BodyInit, contentType: string, cacheControl: string): Promise<boolean> {
  if (!client) {
    console.warn(`[publish] R2 sin configurar; no se publica ${key}`);
    return false;
  }
  const res = await client.fetch(`https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_DATA_BUCKET}/${key}`, {
    method: "PUT",
    body,
    headers: { "content-type": contentType, "cache-control": cacheControl },
  });
  if (!res.ok) throw new Error(`[publish] ${key}: HTTP ${res.status} ${await res.text()}`);
  return true;
}

export const LIVE_CACHE = "public, max-age=10, s-maxage=10, stale-while-revalidate=30";

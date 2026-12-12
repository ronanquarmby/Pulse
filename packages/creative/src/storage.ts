import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { MEDIA_URL_TTL_SECONDS, isSafeObjectKey, signedMediaUrl } from "./images";

export type StoredObject = {
  url: string;
  expiresAt: string;
};

export type ObjectStore = {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  signedGet(key: string): Promise<StoredObject>;
};

export class MemoryObjectStore implements ObjectStore {
  readonly objects = new Map<string, { body: Uint8Array; contentType: string }>();

  constructor(private readonly signer: { baseUrl: string; secret: string; now: () => number }) {}

  async put(key: string, body: Uint8Array, contentType: string) {
    if (!isSafeObjectKey(key)) throw new Error("validation");
    this.objects.set(key, { body, contentType });
  }

  async get(key: string) {
    if (!isSafeObjectKey(key)) return null;
    return this.objects.get(key)?.body ?? null;
  }

  async signedGet(key: string) {
    if (!isSafeObjectKey(key)) throw new Error("validation");
    const expiresAt = this.signer.now() + MEDIA_URL_TTL_SECONDS;
    return {
      url: signedMediaUrl(this.signer.baseUrl, key, expiresAt, this.signer.secret),
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    };
  }
}

export class LocalDiskStore implements ObjectStore {
  constructor(
    private readonly root: string,
    private readonly signer: { baseUrl: string; secret: string },
  ) {}

  async put(key: string, body: Uint8Array, contentType: string) {
    const file = this.resolve(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body);
    await writeFile(`${file}.type`, contentType);
  }

  async get(key: string) {
    try {
      return new Uint8Array(await readFile(this.resolve(key)));
    } catch {
      return null;
    }
  }

  async signedGet(key: string) {
    const expiresAt = Math.floor(Date.now() / 1000) + MEDIA_URL_TTL_SECONDS;
    return {
      url: signedMediaUrl(this.signer.baseUrl, key, expiresAt, this.signer.secret),
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    };
  }

  private resolve(key: string) {
    if (!isSafeObjectKey(key)) throw new Error("validation");
    const file = path.resolve(this.root, ...key.split("/"));
    const root = path.resolve(this.root);
    if (file !== root && !file.startsWith(root + path.sep)) throw new Error("validation");
    return file;
  }
}

type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
};

export function createR2Store(config: R2Config): ObjectStore {
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return {
    async put(key, body, contentType) {
      if (!isSafeObjectKey(key)) throw new Error("validation");
      await client.send(new PutObjectCommand({ Bucket: config.bucket, Key: key, Body: body, ContentType: contentType }));
    },
    async get(key) {
      if (!isSafeObjectKey(key)) return null;
      const result = await client.send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
      const bytes = await result.Body?.transformToByteArray();
      return bytes ? new Uint8Array(bytes) : null;
    },
    async signedGet(key) {
      if (!isSafeObjectKey(key)) throw new Error("validation");
      const url = await getSignedUrl(client, new GetObjectCommand({ Bucket: config.bucket, Key: key }), {
        expiresIn: MEDIA_URL_TTL_SECONDS,
      });
      if (url.includes(config.secretAccessKey)) throw new Error("validation");
      return { url, expiresAt: new Date(Date.now() + MEDIA_URL_TTL_SECONDS * 1000).toISOString() };
    },
  };
}

export const MEDIA_BUCKET = "pulse-media";

type StorageFetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: BodyInit }) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
  text: () => Promise<string>;
  arrayBuffer: () => Promise<ArrayBuffer>;
}>;

export function createSupabaseStore(config: { url: string; serviceRoleKey: string; bucket?: string; fetchImpl?: StorageFetch }): ObjectStore {
  const bucket = config.bucket || MEDIA_BUCKET;
  const root = config.url.replace(/\/$/, "");
  const fetchImpl = config.fetchImpl ?? ((url, init) => fetch(url, init));
  let ready: Promise<void> | null = null;

  function headers(contentType?: string) {
    return {
      authorization: `Bearer ${config.serviceRoleKey}`,
      apikey: config.serviceRoleKey,
      ...(contentType ? { "content-type": contentType } : {}),
    };
  }

  function encodedKey(key: string) {
    if (!isSafeObjectKey(key)) throw new Error("validation");
    return key.split("/").map(encodeURIComponent).join("/");
  }

  function ensureBucket() {
    ready ??= fetchImpl(`${root}/storage/v1/bucket`, {
      method: "POST",
      headers: headers("application/json"),
      body: JSON.stringify({ id: bucket, name: bucket, public: false }),
    }).then(async (response) => {
      if (response.ok || response.status === 409) return;
      const text = await response.text();
      if (/already exists/i.test(text)) return;
      throw new Error("storage_unavailable");
    });
    return ready;
  }

  return {
    async put(key, body, contentType) {
      await ensureBucket();
      const response = await fetchImpl(`${root}/storage/v1/object/${bucket}/${encodedKey(key)}`, {
        method: "POST",
        headers: { ...headers(contentType), "x-upsert": "true" },
        body: new Blob([body]),
      });
      if (!response.ok) throw new Error("storage_unavailable");
    },
    async get(key) {
      await ensureBucket();
      const response = await fetchImpl(`${root}/storage/v1/object/${bucket}/${encodedKey(key)}`, { headers: headers() });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("storage_unavailable");
      return new Uint8Array(await response.arrayBuffer());
    },
    async signedGet(key) {
      await ensureBucket();
      const response = await fetchImpl(`${root}/storage/v1/object/sign/${bucket}/${encodedKey(key)}`, {
        method: "POST",
        headers: headers("application/json"),
        body: JSON.stringify({ expiresIn: MEDIA_URL_TTL_SECONDS }),
      });
      const payload = (await response.json().catch(() => null)) as { signedURL?: string; signedUrl?: string } | null;
      const signed = payload?.signedURL || payload?.signedUrl;
      if (!response.ok || !signed || signed.includes(config.serviceRoleKey)) throw new Error("storage_unavailable");
      const path = signed.startsWith("http") ? signed : `${root}/storage/v1${signed}`;
      return { url: path, expiresAt: new Date(Date.now() + MEDIA_URL_TTL_SECONDS * 1000).toISOString() };
    },
  };
}

export function publicStorageStatus(env: Record<string, string | undefined>) {
  const configured = Boolean((env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL) && env.SUPABASE_SERVICE_ROLE_KEY);
  return {
    mode: configured ? "supabase" as const : "local" as const,
    bucket: configured ? MEDIA_BUCKET : null,
    signedUrlTtlSeconds: MEDIA_URL_TTL_SECONDS,
  };
}

export function createObjectStore(env: Record<string, string | undefined>, local: { root: string; baseUrl: string; secret: string }) {
  const status = publicStorageStatus(env);
  const url = env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL;
  if (status.mode === "supabase" && url && env.SUPABASE_SERVICE_ROLE_KEY) {
    return { mode: status.mode, store: createSupabaseStore({ url, serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY }) };
  }
  return { mode: "local" as const, store: new LocalDiskStore(local.root, { baseUrl: local.baseUrl, secret: local.secret }) };
}

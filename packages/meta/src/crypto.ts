import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import { MetaRequestError } from "./oauth";

export function decodeTokenKey(value: string) {
  const trimmed = value.trim();
  const bytes = /^[a-f0-9]{64}$/i.test(trimmed) ? Buffer.from(trimmed, "hex") : Buffer.from(trimmed, "base64url");
  if (bytes.length !== 32) {
    throw new MetaRequestError("validation", "The token encryption key must be 32 bytes.");
  }
  return bytes;
}

export function encryptSecret(plaintext: string, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSecret(envelope: string, key: Buffer) {
  const parts = envelope.split(".");
  if (parts.length !== 4 || parts[0] !== "v1" || !parts[1] || !parts[2] || !parts[3]) {
    throw new MetaRequestError("token_refused", "The stored Page secret could not be read.");
  }
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(parts[1], "base64url"));
    decipher.setAuthTag(Buffer.from(parts[2], "base64url"));
    const plain = Buffer.concat([decipher.update(Buffer.from(parts[3], "base64url")), decipher.final()]);
    return plain.toString("utf8");
  } catch {
    throw new MetaRequestError("token_refused", "The stored Page secret could not be read.");
  }
}

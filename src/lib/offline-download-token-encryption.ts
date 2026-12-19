import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "crypto";

import { OFFLINE_DOWNLOAD_TOKEN_PATTERN } from "@/lib/offline-download-token";

const VERSION = "v1";
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

function encryptionKey() {
  const secret = process.env.TOKEN_ENCRYPTION_KEY ?? process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error("TOKEN_ENCRYPTION_KEY or NEXTAUTH_SECRET is required.");
  }
  return createHash("sha256").update(secret).digest();
}

export function encryptOfflineDownloadToken(token: string) {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("base64url"),
    authTag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(":");
}

export function decryptOfflineDownloadToken(encryptedToken: string) {
  const [version, ivPart, authTagPart, encryptedPart, ...extra] =
    encryptedToken.split(":");
  if (
    version !== VERSION ||
    !ivPart ||
    !authTagPart ||
    !encryptedPart ||
    extra.length > 0
  ) {
    throw new Error("Invalid encrypted download token.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey(),
    Buffer.from(ivPart, "base64url")
  );
  decipher.setAuthTag(Buffer.from(authTagPart, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedPart, "base64url")),
    decipher.final(),
  ]);

  const token = decrypted.toString("utf8");
  if (!OFFLINE_DOWNLOAD_TOKEN_PATTERN.test(token)) {
    throw new Error("Invalid decrypted download token.");
  }
  return token;
}

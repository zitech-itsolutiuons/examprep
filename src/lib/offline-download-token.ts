import { randomInt } from "crypto";

export const OFFLINE_DOWNLOAD_TOKEN_LENGTH = 12;
export const OFFLINE_DOWNLOAD_TOKEN_PATTERN = /^[A-Z]{12}$/;

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function generateOfflineDownloadToken() {
  return Array.from({ length: OFFLINE_DOWNLOAD_TOKEN_LENGTH }, () =>
    ALPHABET.charAt(randomInt(ALPHABET.length))
  ).join("");
}

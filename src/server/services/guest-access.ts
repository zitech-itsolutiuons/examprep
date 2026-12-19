import { randomInt } from "crypto";

import { connectToDatabase } from "@/lib/mongoose";
import { UserModel } from "@/models";
import { deleteUsers } from "@/server/services/cascade";

export const CODE_TTL_HOURS = 12;
export const GUEST_RETENTION_DAYS = 30;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const ALPHABET = "34679ACDEFGHJKMNPQRTUVWXY";

function randomSegment(length: number) {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[randomInt(ALPHABET.length)];
  }
  return out;
}

/** Generates a credential formatted for reading and typing by hand. */
export function generateCode() {
  return `${randomSegment(4)}-${randomSegment(4)}`;
}

/** Folds case and removes visual separators before hashing a code. */
export function normaliseCode(input: string) {
  return input.trim().toUpperCase().replace(/[\s-]/g, "");
}

/** Removes guest users and their attempts once their session has been lapsed for 30 days. */
export async function sweepExpiredGuests() {
  await connectToDatabase();

  const cutoff = new Date(Date.now() - GUEST_RETENTION_DAYS * DAY_MS);
  const expiredIds = await UserModel.distinct("_id", {
    role: "GUEST",
    guestExpiresAt: { $lt: cutoff },
  });
  const ids = expiredIds.map(String);

  await deleteUsers(ids);

  if (ids.length > 0) {
    console.log(`[guest] retention sweep removed ${ids.length} expired guests`);
  }

  return ids.length;
}

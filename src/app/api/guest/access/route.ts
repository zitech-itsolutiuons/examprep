import { NextResponse } from "next/server";
import { z } from "zod";

import { readJson, validationError } from "@/lib/api";
import { checkDepartmentCode } from "@/server/services/department-access";

const checkSchema = z.object({
  code: z.string().trim().min(1, "Enter the access code").max(40),
});

/**
 * Pre-flight check for the code screen.
 *
 * NextAuth's `authorize` can only answer yes/no, so it can't tell a user *why* a code was
 * refused. The form calls this first to get a specific reason, then signs in. That means a
 * wrong code costs one cheap request and never mints anything.
 *
 * Deliberately unauthenticated — this is the front door. It reveals only whether a code can
 * currently be redeemed; it never returns the department or any code data.
 */
export async function POST(req: Request) {
  const parsed = checkSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);

  if (!(await checkDepartmentCode(parsed.data.code))) {
    return NextResponse.json(
      {
        ok: false,
        reason: "invalid",
        error: "That code is invalid, already used, revoked, or its department is unavailable.",
      },
      { status: 401 }
    );
  }

  return NextResponse.json({ ok: true });
}

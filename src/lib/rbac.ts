import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { isDepartmentGuestSessionValid } from "@/server/services/department-access";
import { connectToDatabase } from "@/lib/mongoose";
import { DepartmentModel, SubjectModel, UserModel } from "@/models";
import { subjectDepartmentFilter } from "@/lib/subject-departments";

type SessionUser = Session["user"];

/**
 * The session as the app should see it, plus why a guest was rejected.
 *
 * `guestRevoked` lets the guards send an expired, revoked, or department-disabled guest back
 * to the code screen instead of the login form.
 */
async function readSession(): Promise<{ user: SessionUser | null; guestRevoked: boolean }> {
  const session = await getServerSession(authOptions);
  const user = session?.user;
  if (!user) return { user: null, guestRevoked: false };

  if (user.role === "GUEST") {
    const valid = await isDepartmentGuestSessionValid({
      id: user.id,
      departmentId: user.departmentId,
      guestAccessCodeId: user.guestAccessCodeId,
      guestExpiresAt: user.guestExpiresAt,
    });
    if (!valid) return { user: null, guestRevoked: true };
  } else {
    await connectToDatabase();
    const account = await UserModel.findOne({ _id: user.id, isActive: true })
      .select("name email role departmentId")
      .lean();
    if (!account) return { user: null, guestRevoked: false };
    user.name = account.name;
    user.email = account.email;
    user.role = account.role;
    user.departmentId = account.departmentId ?? undefined;
  }

  if (user.role !== "GUEST" && user.departmentId) {
    await connectToDatabase();
    const activeDepartment = await DepartmentModel.exists({
      _id: user.departmentId,
      isActive: true,
    });
    if (!activeDepartment) {
      return { user: { ...user, departmentId: undefined }, guestRevoked: false };
    }
  }

  return { user, guestRevoked: false };
}

/**
 * The session user, with lapsed guests treated as signed out.
 *
 * A guest's session ends after 12 hours, if their code is revoked, or if their department is
 * disabled. Checking here means every page and API route inherits the same access boundary.
 */
export async function getCurrentUser() {
  return (await readSession()).user;
}

/** Redirects unauthenticated visitors away. Use at the top of a protected page/layout. */
export async function requireUser() {
  const { user, guestRevoked } = await readSession();
  // A guest whose code was reset, or whose window ran out, goes back to the code screen.
  if (!user) redirect(guestRevoked ? "/access?expired=1" : "/login");
  return user;
}

/**
 * A signed-in student or admin — guests are refused.
 *
 * Guests can sit exams and read their own results, but anything tied to a persistent
 * account (dashboard, history, profile) requires a real one.
 */
export async function requireAccount() {
  const user = await requireUser();
  if (user.role === "GUEST") redirect("/access?from=account");
  return user;
}

/** Redirects non-admins to the student dashboard. Use in the admin layout. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role === "DEPARTMENT_ADMIN") redirect("/admin/subjects");
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** Admin-area entry point; content pages apply the department boundary themselves. */
export async function requireAdminArea() {
  const user = await requireUser();
  if (user.role === "ADMIN") return user;
  if (user.role !== "DEPARTMENT_ADMIN" || !user.departmentId) redirect("/dashboard");
  return user;
}

/** Allows global admins and active department admins to manage department content. */
export async function requireContentAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role === "ADMIN") return user;
  if (user.role !== "DEPARTMENT_ADMIN" || !user.departmentId) redirect("/dashboard");
  return user;
}

/** Department admins can only resolve subjects inside their assigned department. */
export async function canManageSubject(
  user: NonNullable<SessionUser>,
  subjectId: string
) {
  if (user.role === "ADMIN") return true;
  if (user.role !== "DEPARTMENT_ADMIN" || !user.departmentId) return false;

  await connectToDatabase();
  return !!(await SubjectModel.exists({
    _id: subjectId,
    ...subjectDepartmentFilter(user.departmentId),
  }));
}

export function subjectAdminFilter(user: NonNullable<SessionUser>) {
  return user.role === "DEPARTMENT_ADMIN"
    ? subjectDepartmentFilter(user.departmentId)
    : {};
}

// --- For API route handlers (JSON responses, no redirect) ------------------

type ApiAuthResult<T> = { user: T; error?: undefined } | { user?: undefined; error: NextResponse };

export async function requireApiUser(): Promise<ApiAuthResult<SessionUser>> {
  const { user } = await readSession();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { user };
}

/**
 * API equivalent of `requireAccount`: rejects guests with 403.
 *
 * Used by the endpoints behind account-only screens (profile, progress) so a guest token
 * can't reach them directly even though the pages are already gated.
 */
export async function requireApiAccount(): Promise<ApiAuthResult<SessionUser>> {
  const result = await requireApiUser();
  if (result.error) return result;
  if (result.user.role === "GUEST") {
    return {
      error: NextResponse.json(
        { error: "This action needs a registered account." },
        { status: 403 }
      ),
    };
  }
  return result;
}

export async function requireApiAdmin(): Promise<ApiAuthResult<SessionUser>> {
  const result = await requireApiUser();
  if (result.error) return result;
  if (result.user.role !== "ADMIN") {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return result;
}

export async function requireApiContentAdmin(): Promise<ApiAuthResult<SessionUser>> {
  const result = await requireApiUser();
  if (result.error) return result;
  if (result.user.role === "ADMIN") return result;

  if (result.user.role !== "DEPARTMENT_ADMIN" || !result.user.departmentId) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return result;
}

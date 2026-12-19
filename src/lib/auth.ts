import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { connectToDatabase } from "@/lib/mongoose";
import { UserModel } from "@/models";
import { verifyPassword } from "@/lib/password";
import { redeemDepartmentCode } from "@/server/services/department-access";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        await connectToDatabase();
        const user = await UserModel.findOne({
          email: credentials.email.toLowerCase(),
        }).lean();

        if (!user || !user.isActive) return null;

        // Guest rows have no real password. Refused before the comparison so the sentinel
        // hash is never even reachable through this path.
        if (user.role === "GUEST") return null;

        const valid = await verifyPassword(credentials.password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          departmentId: user.departmentId ?? undefined,
          image: user.avatarUrl ?? undefined,
        };
      },
    }),

    /**
     * Account-free access: a one-time code grants access to one department.
     *
     * Modelled as a second credentials provider so a redeemed code produces an ordinary JWT
     * session. Everything downstream — middleware, the RBAC guards, the exam engine — then
     * treats a guest like any other signed-in user, with `role` and the two guest claims
     * doing the discriminating.
     */
    CredentialsProvider({
      id: "access-code",
      name: "Access code",
      credentials: {
        code: { label: "Access code", type: "text" },
        name: { label: "Your name", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.code) return null;

        const outcome = await redeemDepartmentCode(credentials.code, credentials.name ?? "");
        // Returning null collapses every failure into one "invalid" message at the form.
        // The reason is reported by /api/guest/access instead, which the form calls first.
        if (!outcome.ok) return null;

        return {
          id: outcome.userId,
          name: outcome.name,
          // Never surfaced to the user; the guest row's address is synthetic.
          email: "",
          role: "GUEST" as const,
          departmentId: outcome.departmentId,
          guestAccessCodeId: outcome.accessCodeId,
          guestExpiresAt: outcome.expiresAt.getTime(),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: typeof token.role }).role;
        token.departmentId = undefined;
        token.guestAccessCodeId = undefined;
        token.guestExpiresAt = undefined;

        // The signed token carries the scope and access-code identity used by the shared
        // guest-session validator.
        const guest = user as {
          departmentId?: string;
          guestAccessCodeId?: string;
          guestExpiresAt?: number;
        };
        if (guest.departmentId !== undefined) token.departmentId = guest.departmentId;
        if (guest.guestAccessCodeId !== undefined) {
          token.guestAccessCodeId = guest.guestAccessCodeId;
        }
        if (guest.guestExpiresAt !== undefined) token.guestExpiresAt = guest.guestExpiresAt;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.departmentId = token.departmentId;
        session.user.guestAccessCodeId = token.guestAccessCodeId;
        session.user.guestExpiresAt = token.guestExpiresAt;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

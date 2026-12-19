import { Role } from "@/types/models";
import { DefaultSession, DefaultUser } from "next-auth";
import { JWT as DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      departmentId?: string;
      /** GUEST sessions only: epoch ms at which this session lapses. */
      guestExpiresAt?: number;
      /** GUEST sessions only: the one-time department code that created this session. */
      guestAccessCodeId?: string;
    } & DefaultSession["user"];
  }

  interface User extends DefaultUser {
    role: Role;
    departmentId?: string;
    guestExpiresAt?: number;
    guestAccessCodeId?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    role: Role;
    departmentId?: string;
    guestExpiresAt?: number;
    guestAccessCodeId?: string;
  }
}

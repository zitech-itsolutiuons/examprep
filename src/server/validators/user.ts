import { z } from "zod";

/** Admin-side patch for another account. Deliberately narrow — no password or email edits. */
export const adminUserUpdateSchema = z
  .object({
    role: z.enum(["STUDENT", "ADMIN"]).optional(),
    isActive: z.boolean().optional(),
    departmentId: z.string().trim().min(1).nullable().optional(),
    downloadTokenLimit: z.number().int().min(0).max(100).optional(),
  })
  .refine(
    (value) =>
      value.role !== undefined ||
      value.isActive !== undefined ||
      value.departmentId !== undefined ||
      value.downloadTokenLimit !== undefined,
    {
    message: "Nothing to update",
    }
  );

export type AdminUserUpdateInput = z.infer<typeof adminUserUpdateSchema>;

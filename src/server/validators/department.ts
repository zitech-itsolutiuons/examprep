import { z } from "zod";

export const departmentCreateSchema = z.object({
  name: z.string().trim().min(2, "Department name must be at least 2 characters").max(80),
  description: z.string().trim().max(500).optional().or(z.literal("")),
});

export const departmentUpdateSchema = z.object({
  isActive: z.boolean(),
});

export const departmentAdminCreateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  downloadTokenLimit: z.number().int().min(0).max(100).default(5),
});

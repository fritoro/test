import { z } from "zod";

export const PaginationQuerySchema = z.object({
  userId: z.union([z.string(), z.number()]).transform(Number),
  limit: z
    .string()
    .optional()
    .default("20")
    .transform((val) => {
      const num = Number(val);
      if (isNaN(num)) return 20;
      return Math.min(Math.max(num, 1), 100);
    }),
  offset: z
    .string()
    .optional()
    .default("0")
    .transform((val) => {
      const num = Number(val);
      if (isNaN(num)) return 0;
      return Math.max(num, 0);
    }),
});

export const TwoIdsSchema = z.object({
  id1: z.union([z.string(), z.number()]).transform(Number),
  id2: z.union([z.string(), z.number()]).transform(Number),
});

export const UserIdParamSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(Number),
});

export const SearchQuerySchema = z.object({
  q: z
    .string()
    .min(1, "Search query cannot be empty")
    .max(50, "Search query too long (max 50 characters)")
    .trim(),
});

export const BlockUserBodySchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  block: z.boolean(),
});

export const SendMessageBodySchema = z.object({
  sender_id: z.union([z.string(), z.number()]).transform(Number),
  receiver_id: z.union([z.string(), z.number()]).transform(Number),
  content: z
    .string()
    .min(1, "Message content cannot be empty")
    .max(1000, "Message too long (max 1000 characters)")
    .trim(),
});

export const OnlineFriendSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatarurl: z.string(),
  online_friends: z.number().optional(),
});

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type SearchQuery = z.infer<typeof SearchQuerySchema>;
export type UserIdParam = z.infer<typeof UserIdParamSchema>;
export type BlockUserBody = z.infer<typeof BlockUserBodySchema>;
export type SendMessageBody = z.infer<typeof SendMessageBodySchema>;
export type OnlineFriend = z.infer<typeof OnlineFriendSchema>;

export type ValidationSuccess<T> = { success: true; data: T };
export type ValidationError = { success: false; error: string };
export type ValidationResult<T> = ValidationSuccess<T> | ValidationError;

export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  try {
    const validated = schema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.issues
        .map((err) => `${err.path.join(".")}: ${err.message}`)
        .join(", ");
      return { success: false, error: errorMessage };
    }
    return { success: false, error: "Validation failed" };
  }
}

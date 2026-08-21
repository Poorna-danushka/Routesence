import { z } from "zod";

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string()
      .email()
      .transform((value) => value.toLowerCase()),
    password: z.string().min(8).max(128),
  }),
  params: z.object({}),
  query: z.object({}),
});

export const refreshSchema = z.object({
  body: z.object({ refreshToken: z.string().min(20) }),
  params: z.object({}),
  query: z.object({}),
});

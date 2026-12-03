import { z } from "zod";

export const markdownSchema = z.object({
  title: z.string().max(255).optional(),
  markdown: z.string().min(1, "Please enter Markdown content"),
  sanitize: z.boolean(),
});

export type MarkdownFormValues = z.infer<typeof markdownSchema>;

export const diffSchema = z.object({
  left: z.string(),
  right: z.string(),
  mode: z.enum(["line", "word", "char", "json"]),
  ignoreWhitespace: z.boolean(),
});

export type DiffFormValues = z.infer<typeof diffSchema>;

export const shortUrlSchema = z.object({
  url: z
    .string()
    .min(1, "URL is required")
    .max(2048, "URL must be under 2048 characters")
    .refine((val) => /^https?:\/\//i.test(val.trim()), "URL must start with http:// or https://"),
  customAlias: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.trim() === "" || /^[a-zA-Z0-9_-]{3,32}$/.test(val.trim()),
      "Alias must be 3-32 characters (letters, numbers, '-' or '_')"
    ),
  title: z.string().max(255).optional(),
  expiresInDays: z.number().int().min(0).max(365),
});

export type ShortURLFormValues = z.infer<typeof shortUrlSchema>;

import dotenv from 'dotenv';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce
    .number()
    .int()
    .min(1, 'PORT must be >= 1')
    .max(65535, 'PORT must be <= 65535')
    .default(3000),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  GROQ_API_KEY: z.string().optional().default(''),
  GROQ_MODEL: z.string().optional().default(''),
});

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Validates raw environment variables against the application schema.
 * Throws a descriptive error without echoing secret values if validation fails.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const normalized: Record<string, string | undefined> = { ...rawEnv };
  if (normalized.PORT === '') {
    delete normalized.PORT;
  }
  if (normalized.NODE_ENV === '') {
    delete normalized.NODE_ENV;
  }

  const parsed = envSchema.safeParse(normalized);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  return parsed.data;
}

/**
 * Loads .env (if present) and returns validated environment configuration.
 */
export function loadEnv(): AppEnv {
  dotenv.config();
  return parseEnv(process.env);
}
